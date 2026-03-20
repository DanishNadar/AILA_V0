import { getAppConfig } from '../lib/app-config.mjs';
import { getScenarioById } from '../lib/scenario-store.mjs';
import { buildConversationMessages } from '../lib/prompt-builder.mjs';
import { chatCompletionsStream } from '../lib/groq.mjs';
import { demoConversationReply } from '../lib/demo-ai.mjs';
import { errorJson, ndjsonEvent, withSecurityHeaders } from '../lib/response-utils.mjs';

function collectAssistantTextFromSseChunk(lines) {
  let text = '';
  for (const line of lines) {
    if (!line.startsWith('data:')) continue;
    const value = line.slice(5).trim();
    if (!value || value === '[DONE]') continue;
    try {
      const parsed = JSON.parse(value);
      const delta = parsed?.choices?.[0]?.delta?.content;
      if (delta) text += delta;
    } catch {
      // ignore malformed partial lines
    }
  }
  return text;
}

function normalizeText(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function looksTooSimilar(currentReply, history) {
  const priorAssistant = [...(history || [])].reverse().find((item) => item?.role === 'assistant' && item?.content)?.content || '';
  if (!priorAssistant || !currentReply) return false;
  const current = normalizeText(currentReply);
  const prior = normalizeText(priorAssistant);
  if (!current || !prior) return false;
  if (current === prior) return true;
  if (current.includes('that response helps especially because it feels more specific and accountable')) return true;
  const currentWords = new Set(current.split(' ').filter(Boolean));
  const priorWords = new Set(prior.split(' ').filter(Boolean));
  let overlap = 0;
  for (const word of currentWords) {
    if (priorWords.has(word)) overlap += 1;
  }
  const similarity = overlap / Math.max(currentWords.size, priorWords.size, 1);
  return similarity > 0.88;
}

async function generateLiveReply({ scenario, history, userText, config, retryReason = '' }) {
  const messages = buildConversationMessages({ scenario, history, userText, retryReason });
  const providerResponse = await chatCompletionsStream(messages, {
    maxTokens: Math.min(Number(scenario.maxResponseTokens || config.maxResponseTokens), 220),
    temperature: Number(scenario.temperature || 0.45)
  });

  const reader = providerResponse.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let finalReply = '';

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const events = buffer.split('\n\n');
    buffer = events.pop() || '';
    for (const event of events) {
      const lines = event.split('\n').map((item) => item.trim()).filter(Boolean);
      const deltaText = collectAssistantTextFromSseChunk(lines);
      if (deltaText) {
        finalReply += deltaText;
      }
    }
  }

  return finalReply.trim();
}

export async function POST(request) {
  if (request.method !== 'POST') {
    return withSecurityHeaders(errorJson('Method not allowed', 405));
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return withSecurityHeaders(errorJson('Invalid JSON body', 400));
  }

  const scenario = await getScenarioById(body.scenarioId);
  if (!scenario) {
    return withSecurityHeaders(errorJson('Unknown scenario', 404));
  }

  const userText = String(body.userText || '').trim();
  const history = Array.isArray(body.history) ? body.history.slice(-8) : [];
  if (!userText) {
    return withSecurityHeaders(errorJson('Missing userText', 400));
  }

  const config = getAppConfig();
  const stream = new ReadableStream({
    async start(controller) {
      const encoder = new TextEncoder();
      controller.enqueue(encoder.encode(ndjsonEvent('meta', {
        provider: 'Groq',
        model: config.chatModel,
        scenarioId: scenario.id,
        demoMode: config.demoMode
      })));

      try {
        if (config.demoMode) {
          const reply = demoConversationReply({ scenario, userText, history });
          const chunks = reply.match(/.{1,24}(\s|$)/g) || [reply];
          for (const chunk of chunks) {
            controller.enqueue(encoder.encode(ndjsonEvent('delta', { text: chunk })));
            await new Promise((resolve) => setTimeout(resolve, 25));
          }
          controller.enqueue(encoder.encode(ndjsonEvent('done', { reply })));
          controller.close();
          return;
        }

        let finalReply = await generateLiveReply({ scenario, history, userText, config });
        if (looksTooSimilar(finalReply, history)) {
          finalReply = await generateLiveReply({
            scenario,
            history,
            userText,
            config,
            retryReason: 'Your first draft was too repetitive or too generic. Respond directly to the latest user message with a fresh, situation-specific reply that moves the conversation forward naturally.'
          });
        }

        if (!finalReply) {
          throw new Error('The model returned an empty reply');
        }

        const chunks = finalReply.match(/.{1,32}(\s|$)/g) || [finalReply];
        for (const chunk of chunks) {
          controller.enqueue(encoder.encode(ndjsonEvent('delta', { text: chunk })));
          await new Promise((resolve) => setTimeout(resolve, 8));
        }

        controller.enqueue(encoder.encode(ndjsonEvent('done', { reply: finalReply.trim() })));
        controller.close();
      } catch (error) {
        controller.enqueue(encoder.encode(ndjsonEvent('error', {
          error: error?.message || 'Chat failed'
        })));
        controller.close();
      }
    }
  });

  return withSecurityHeaders(new Response(stream, {
    headers: {
      'Content-Type': 'application/x-ndjson; charset=utf-8',
      'Cache-Control': 'no-store'
    }
  }));
}

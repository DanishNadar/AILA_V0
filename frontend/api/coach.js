import { getAppConfig } from '../lib/app-config.mjs';
import { getScenarioById } from '../lib/scenario-store.mjs';
import { buildCoachMessages } from '../lib/prompt-builder.mjs';
import { chatCompletionJson } from '../lib/groq.mjs';
import { demoCoachNote } from '../lib/demo-ai.mjs';
import { errorJson, json, withSecurityHeaders } from '../lib/response-utils.mjs';

function safeCoachFallback() {
  return {
    strength: 'You kept the conversation moving instead of avoiding it.',
    watchOut: 'Do not slip into defending your intent before you understand the impact.',
    nextMove: 'Name one specific thing you heard and ask what support or change would help next.',
    reflectionQuestion: 'What signal did you give that the other person could trust this conversation?'
  };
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

  const latestUserText = String(body.latestUserText || '').trim();
  const latestAssistantText = String(body.latestAssistantText || '').trim();
  const history = Array.isArray(body.history) ? body.history.slice(-8) : [];
  if (!latestUserText || !latestAssistantText) {
    return withSecurityHeaders(errorJson('Missing latest turn context', 400));
  }

  const config = getAppConfig();
  if (config.demoMode) {
    return withSecurityHeaders(json({ coach: demoCoachNote({ scenario }) }));
  }

  try {
    const messages = buildCoachMessages({ scenario, history, latestUserText, latestAssistantText });
    const providerJson = await chatCompletionJson(messages, {
      maxTokens: Math.min(Number(scenario.maxCoachTokens || config.maxCoachTokens), 130),
      temperature: 0.2,
      responseFormat: { type: 'json_object' }
    });

    const content = providerJson?.choices?.[0]?.message?.content || '{}';
    let coach;
    try {
      coach = JSON.parse(content);
    } catch {
      coach = safeCoachFallback();
    }

    coach = {
      strength: String(coach.strength || safeCoachFallback().strength),
      watchOut: String(coach.watchOut || safeCoachFallback().watchOut),
      nextMove: String(coach.nextMove || safeCoachFallback().nextMove),
      reflectionQuestion: String(coach.reflectionQuestion || safeCoachFallback().reflectionQuestion)
    };

    return withSecurityHeaders(json({ coach }));
  } catch (error) {
    return withSecurityHeaders(json({ coach: safeCoachFallback(), warning: error?.message || 'Coach generation failed' }));
  }
}

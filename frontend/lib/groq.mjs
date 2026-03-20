import { getAppConfig } from './app-config.mjs';

const GROQ_BASE_URL = 'https://api.groq.com/openai/v1';

function requireApiKey() {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    throw new Error('Missing GROQ_API_KEY');
  }
  return apiKey;
}

function defaultHeaders() {
  return {
    Authorization: `Bearer ${requireApiKey()}`
  };
}

export async function chatCompletionsStream(messages, { temperature = 0.35, maxTokens } = {}) {
  const config = getAppConfig();
  const response = await fetch(`${GROQ_BASE_URL}/chat/completions`, {
    method: 'POST',
    headers: {
      ...defaultHeaders(),
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      model: config.chatModel,
      messages,
      temperature,
      max_completion_tokens: maxTokens || config.maxResponseTokens,
      stream: true
    })
  });

  if (!response.ok || !response.body) {
    const detail = await response.text();
    throw new Error(`Groq chat failed: ${response.status} ${detail}`);
  }
  return response;
}

export async function chatCompletionJson(messages, { temperature = 0.2, maxTokens, responseFormat } = {}) {
  const config = getAppConfig();
  const body = {
    model: config.chatModel,
    messages,
    temperature,
    max_completion_tokens: maxTokens || config.maxCoachTokens
  };
  if (responseFormat) {
    body.response_format = responseFormat;
  }

  const response = await fetch(`${GROQ_BASE_URL}/chat/completions`, {
    method: 'POST',
    headers: {
      ...defaultHeaders(),
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(body)
  });

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`Groq coach failed: ${response.status} ${detail}`);
  }
  return response.json();
}

export async function transcribeAudio(formData) {
  const config = getAppConfig();
  const providerForm = new FormData();
  providerForm.set('model', config.sttModel);
  const file = formData.get('file');
  if (!file) throw new Error('Missing audio file');
  providerForm.set('file', file, file.name || 'audio.webm');
  const language = formData.get('language');
  if (language) providerForm.set('language', String(language));

  const response = await fetch(`${GROQ_BASE_URL}/audio/transcriptions`, {
    method: 'POST',
    headers: defaultHeaders(),
    body: providerForm
  });

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`Groq transcription failed: ${response.status} ${detail}`);
  }
  return response.json();
}

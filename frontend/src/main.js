const state = {
  config: null,
  terms: null,
  scenarios: [],
  importedScenarios: [],
  selectedScenarioId: '',
  history: [],
  currentStreamText: '',
  mediaRecorder: null,
  recordedChunks: [],
  isRecording: false,
  requestInFlight: false
};

const el = {
  appTitle: document.getElementById('appTitle'),
  providerLabel: document.getElementById('providerLabel'),
  modelLabel: document.getElementById('modelLabel'),
  privacyLabel: document.getElementById('privacyLabel'),
  scenarioSelect: document.getElementById('scenarioSelect'),
  scenarioDescription: document.getElementById('scenarioDescription'),
  userRoleText: document.getElementById('userRoleText'),
  counterpartText: document.getElementById('counterpartText'),
  focusText: document.getElementById('focusText'),
  openingContext: document.getElementById('openingContext'),
  composer: document.getElementById('composer'),
  sendBtn: document.getElementById('sendBtn'),
  resetBtn: document.getElementById('resetBtn'),
  recordBtn: document.getElementById('recordBtn'),
  stopRecordBtn: document.getElementById('stopRecordBtn'),
  audioUploadInput: document.getElementById('audioUploadInput'),
  scenarioImportInput: document.getElementById('scenarioImportInput'),
  exportTemplateBtn: document.getElementById('exportTemplateBtn'),
  statusText: document.getElementById('statusText'),
  micText: document.getElementById('micText'),
  conversationLog: document.getElementById('conversationLog'),
  coachState: document.getElementById('coachState'),
  coachCards: document.getElementById('coachCards'),
  coachStrength: document.getElementById('coachStrength'),
  coachWatchOut: document.getElementById('coachWatchOut'),
  coachNextMove: document.getElementById('coachNextMove'),
  coachQuestion: document.getElementById('coachQuestion'),
  reflectionList: document.getElementById('reflectionList'),
  termsDialog: document.getElementById('termsDialog'),
  termsTitle: document.getElementById('termsTitle'),
  termsSummary: document.getElementById('termsSummary'),
  termsSections: document.getElementById('termsSections'),
  termsCheckbox: document.getElementById('termsCheckbox'),
  termsAcceptanceLabel: document.getElementById('termsAcceptanceLabel'),
  termsFooter: document.getElementById('termsFooter'),
  termsAcceptBtn: document.getElementById('termsAcceptBtn')
};

function api(path) {
  return path;
}

function setStatus(text) {
  el.statusText.textContent = text;
}

function setMicStatus(text) {
  el.micText.textContent = text;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function addMessage(role, text, cssClass = role) {
  const wrapper = document.createElement('article');
  wrapper.className = `message ${cssClass}`;
  const who = document.createElement('div');
  who.className = 'who';
  who.textContent = role === 'assistant' ? currentScenario()?.counterpartName || 'Counterpart' : role === 'user' ? 'You' : 'AILA';
  const body = document.createElement('div');
  body.innerHTML = escapeHtml(text).replace(/\n/g, '<br>');
  wrapper.append(who, body);
  el.conversationLog.appendChild(wrapper);
  el.conversationLog.scrollTop = el.conversationLog.scrollHeight;
  return { wrapper, body };
}

function currentScenario() {
  return state.scenarios.find((scenario) => scenario.id === state.selectedScenarioId) || null;
}

function mergedScenarios() {
  return [...state.scenarios];
}

function renderScenarioMeta() {
  const scenario = currentScenario();
  if (!scenario) return;
  el.scenarioDescription.textContent = scenario.description;
  el.userRoleText.textContent = scenario.userRole;
  el.counterpartText.textContent = `${scenario.counterpartName} · ${scenario.counterpartRole}`;
  el.focusText.textContent = (scenario.focus || []).join(', ');
  el.openingContext.textContent = scenario.premise;
  el.reflectionList.innerHTML = '';
  (scenario.reflectionQuestions || []).forEach((question) => {
    const li = document.createElement('li');
    li.textContent = question;
    el.reflectionList.appendChild(li);
  });
}

function resetCoach() {
  el.coachCards.classList.add('hidden');
  el.coachState.textContent = 'Send a message to get coaching feedback.';
}

function resetConversation() {
  const scenario = currentScenario();
  if (!scenario) return;
  state.history = [];
  state.currentStreamText = '';
  el.conversationLog.innerHTML = '';
  addMessage('note', `Scenario start: ${scenario.openingMessage}`, 'note');
  addMessage('assistant', scenario.openingMessage, 'assistant');
  state.history.push({ role: 'assistant', content: scenario.openingMessage });
  el.composer.value = '';
  resetCoach();
  setStatus('Ready');
  renderScenarioMeta();
}

async function loadJson(path) {
  const response = await fetch(api(path), { cache: 'no-store' });
  if (!response.ok) {
    throw new Error(`${path} failed with ${response.status}`);
  }
  return response.json();
}

async function loadJsonWithFallback(primaryPath, fallbackPath, normalize = (value) => value) {
  try {
    return normalize(await loadJson(primaryPath));
  } catch (primaryError) {
    if (!fallbackPath) throw primaryError;
    try {
      return normalize(await loadJson(fallbackPath));
    } catch (fallbackError) {
      throw new Error(`${primaryError.message}; fallback ${fallbackError.message}`);
    }
  }
}

function renderTerms(terms) {
  el.termsTitle.textContent = terms.title;
  el.termsSummary.textContent = `${terms.summary} Effective date: ${terms.effectiveDate}.`;
  el.termsAcceptanceLabel.textContent = terms.acceptanceLabel;
  el.termsFooter.textContent = terms.footerNote;
  el.termsSections.innerHTML = '';
  for (const section of terms.sections || []) {
    const article = document.createElement('article');
    article.innerHTML = `<h3>${escapeHtml(section.heading)}</h3><p>${escapeHtml(section.body)}</p>`;
    el.termsSections.appendChild(article);
  }
}

function maybeShowTerms() {
  if (!state.terms) return;
  renderTerms(state.terms);
  el.termsCheckbox.checked = false;
  el.termsAcceptBtn.disabled = true;
  el.termsDialog.showModal();
}

async function boot() {
  try {
    const config = await loadJson('/api/config');
    const scenarios = await loadJsonWithFallback('/api/scenarios', '/data/scenarios.json', (payload) => Array.isArray(payload) ? payload : (payload.scenarios || []));
    const terms = await loadJsonWithFallback('/api/terms', '/data/terms.json');

    state.config = config;
    state.terms = terms;
    state.scenarios = scenarios || [];

    const storedImports = localStorage.getItem('aila_imported_scenarios');
    if (storedImports) {
      try {
        const parsed = JSON.parse(storedImports);
        if (Array.isArray(parsed) && parsed.length) {
          state.scenarios.push(...parsed);
        }
      } catch {
        // ignore
      }
    }

    el.appTitle.textContent = config.appTitle;
    document.title = `${config.appTitle} | Leadership practice`;
    el.providerLabel.textContent = config.provider;
    el.modelLabel.textContent = `${config.chatModel} · ${config.demoMode ? 'demo' : 'live'}`;
    el.privacyLabel.textContent = config.zdrExpected ? 'ZDR expected' : 'Standard provider controls';

    renderScenarioOptions();
    wireEvents();
    detectMicSupport();
    maybeShowTerms();
    setStatus('Ready');
  } catch (error) {
    setStatus(`Startup error: ${error.message}`);
  }
}

function renderScenarioOptions() {
  el.scenarioSelect.innerHTML = '';
  for (const scenario of mergedScenarios()) {
    const option = document.createElement('option');
    option.value = scenario.id;
    option.textContent = `${scenario.title} — ${scenario.description}`;
    el.scenarioSelect.appendChild(option);
  }
  state.selectedScenarioId = state.scenarios[0]?.id || '';
  el.scenarioSelect.value = state.selectedScenarioId;
  renderScenarioMeta();
  resetConversation();
}

function detectMicSupport() {
  const hasGetUserMedia = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
  const hasMediaRecorder = typeof MediaRecorder !== 'undefined';
  if (hasGetUserMedia && hasMediaRecorder) {
    setMicStatus('Ready');
    return;
  }
  setMicStatus('Use audio upload fallback');
}

async function startRecording() {
  if (!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia) || typeof MediaRecorder === 'undefined') {
    setStatus('Live mic recording is not available in this browser. Use Upload audio instead.');
    return;
  }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const mimeCandidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'];
    let mimeType = '';
    for (const candidate of mimeCandidates) {
      if (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(candidate)) {
        mimeType = candidate;
        break;
      }
    }
    state.recordedChunks = [];
    state.mediaRecorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
    state.mediaRecorder.ondataavailable = (event) => {
      if (event.data && event.data.size > 0) state.recordedChunks.push(event.data);
    };
    state.mediaRecorder.onstop = async () => {
      stream.getTracks().forEach((track) => track.stop());
      state.isRecording = false;
      el.recordBtn.classList.remove('hidden');
      el.stopRecordBtn.classList.add('hidden');
      if (!state.recordedChunks.length) {
        setStatus('No audio was captured.');
        return;
      }
      const blob = new Blob(state.recordedChunks, { type: state.recordedChunks[0]?.type || 'audio/webm' });
      await transcribeBlob(blob, 'recording.webm');
    };
    state.mediaRecorder.start();
    state.isRecording = true;
    el.recordBtn.classList.add('hidden');
    el.stopRecordBtn.classList.remove('hidden');
    setStatus('Recording...');
  } catch (error) {
    setStatus(`Microphone access failed: ${error.message}`);
  }
}

function stopRecording() {
  if (state.mediaRecorder && state.isRecording) {
    state.mediaRecorder.stop();
    setStatus('Transcribing audio...');
  }
}

async function transcribeBlob(blob, filename) {
  try {
    setStatus('Transcribing audio...');
    const form = new FormData();
    form.set('file', blob, filename);
    form.set('language', 'en');
    const response = await fetch(api('/api/transcribe'), { method: 'POST', body: form });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error || 'Transcription failed');
    el.composer.value = payload.text || '';
    setStatus('Transcription ready. Review and send when you are ready.');
  } catch (error) {
    setStatus(`Transcription failed: ${error.message}`);
  }
}

async function streamConversation(userText) {
  const response = await fetch(api('/api/chat-stream'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      scenarioId: state.selectedScenarioId,
      userText,
      history: state.history
    })
  });

  if (!response.ok || !response.body) {
    const payload = await response.text();
    throw new Error(payload || `Chat failed with ${response.status}`);
  }

  const assistantMessage = addMessage('assistant', '', 'assistant');
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let assistantText = '';

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() || '';
    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line) continue;
      let event;
      try {
        event = JSON.parse(line);
      } catch {
        continue;
      }
      if (event.event === 'delta') {
        assistantText += event.text || '';
        assistantMessage.body.innerHTML = escapeHtml(assistantText).replace(/\n/g, '<br>');
        el.conversationLog.scrollTop = el.conversationLog.scrollHeight;
      } else if (event.event === 'error') {
        throw new Error(event.error || 'Streaming error');
      }
    }
  }

  assistantText = assistantText.trim();
  return assistantText;
}

async function requestCoach(latestUserText, latestAssistantText) {
  el.coachState.textContent = 'Generating coaching reflection...';
  try {
    const response = await fetch(api('/api/coach'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        scenarioId: state.selectedScenarioId,
        history: state.history,
        latestUserText,
        latestAssistantText
      })
    });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error || 'Coach request failed');
    const coach = payload.coach;
    el.coachStrength.textContent = coach.strength;
    el.coachWatchOut.textContent = coach.watchOut;
    el.coachNextMove.textContent = coach.nextMove;
    el.coachQuestion.textContent = coach.reflectionQuestion;
    el.coachCards.classList.remove('hidden');
    el.coachState.textContent = 'Reflection ready.';
  } catch (error) {
    el.coachState.textContent = `Coaching note unavailable: ${error.message}`;
  }
}

async function handleSend() {
  const userText = el.composer.value.trim();
  if (!userText || state.requestInFlight) return;
  state.requestInFlight = true;
  el.sendBtn.disabled = true;
  el.recordBtn.disabled = true;
  addMessage('user', userText, 'user');
  el.composer.value = '';
  setStatus('Generating response...');

  try {
    const assistantText = await streamConversation(userText);
    state.history.push({ role: 'user', content: userText });
    state.history.push({ role: 'assistant', content: assistantText });
    setStatus('Response ready');
    await requestCoach(userText, assistantText);
  } catch (error) {
    addMessage('note', `Error: ${error.message}`, 'error');
    setStatus(`Error: ${error.message}`);
  } finally {
    state.requestInFlight = false;
    el.sendBtn.disabled = false;
    el.recordBtn.disabled = false;
  }
}

async function importScenariosFromFile(file) {
  try {
    const text = await file.text();
    const parsed = JSON.parse(text);
    if (!Array.isArray(parsed)) throw new Error('Scenario file must contain an array');
    for (const item of parsed) {
      if (!item.id || !item.title || !item.openingMessage) {
        throw new Error('Each scenario must include id, title, and openingMessage');
      }
    }
    state.scenarios = [...state.scenarios, ...parsed];
    localStorage.setItem('aila_imported_scenarios', JSON.stringify(parsed));
    renderScenarioOptions();
    setStatus(`Imported ${parsed.length} scenario(s) for this browser.`);
  } catch (error) {
    setStatus(`Scenario import failed: ${error.message}`);
  }
}

function downloadTemplate() {
  fetch('/data/scenario-template.json')
    .then((response) => response.text())
    .then((content) => {
      const blob = new Blob([content], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'aila-scenario-template.json';
      a.click();
      URL.revokeObjectURL(url);
    });
}

function wireEvents() {
  el.scenarioSelect.addEventListener('change', () => {
    state.selectedScenarioId = el.scenarioSelect.value;
    resetConversation();
  });

  el.resetBtn.addEventListener('click', resetConversation);
  el.sendBtn.addEventListener('click', handleSend);
  el.recordBtn.addEventListener('click', startRecording);
  el.stopRecordBtn.addEventListener('click', stopRecording);
  el.audioUploadInput.addEventListener('change', async (event) => {
    const file = event.target.files?.[0];
    if (file) await transcribeBlob(file, file.name || 'upload-audio');
    event.target.value = '';
  });
  el.scenarioImportInput.addEventListener('change', async (event) => {
    const file = event.target.files?.[0];
    if (file) await importScenariosFromFile(file);
    event.target.value = '';
  });
  el.exportTemplateBtn.addEventListener('click', downloadTemplate);
  el.composer.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      handleSend();
    }
  });
  el.termsCheckbox.addEventListener('change', () => {
    el.termsAcceptBtn.disabled = !el.termsCheckbox.checked;
  });
  document.getElementById('termsForm').addEventListener('submit', (event) => {
    if (!el.termsCheckbox.checked) {
      event.preventDefault();
      return;
    }
    el.termsDialog.close();
    setStatus('Ready');
  });
}

boot();

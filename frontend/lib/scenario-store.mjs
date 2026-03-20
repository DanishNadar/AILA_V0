import { readJson } from './file-utils.mjs';

let cached = null;

export async function loadScenarios() {
  if (!cached) cached = await readJson('data/scenarios.json');
  return cached;
}

export async function getScenarioById(id) {
  const scenarios = await loadScenarios();
  return scenarios.find((scenario) => scenario.id === id) || null;
}

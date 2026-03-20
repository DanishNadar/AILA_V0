import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const filePath = path.join(__dirname, 'data', 'scenarios.json');
const raw = await readFile(filePath, 'utf8');
const scenarios = JSON.parse(raw);

if (!Array.isArray(scenarios) || scenarios.length === 0) {
  throw new Error('scenarios.json must contain a non-empty array');
}

const required = [
  'id',
  'title',
  'description',
  'userRole',
  'counterpartName',
  'counterpartRole',
  'premise',
  'desiredOutcome',
  'openingMessage',
  'focus'
];

const seen = new Set();
for (const scenario of scenarios) {
  for (const key of required) {
    if (!(key in scenario)) {
      throw new Error(`Scenario missing required key: ${key}`);
    }
  }
  if (seen.has(scenario.id)) {
    throw new Error(`Duplicate scenario id: ${scenario.id}`);
  }
  seen.add(scenario.id);
  if (!Array.isArray(scenario.focus) || scenario.focus.length === 0) {
    throw new Error(`Scenario ${scenario.id} must have at least one focus item`);
  }
}

console.log(`[AILA][validate] scenarios ok (${scenarios.length})`);

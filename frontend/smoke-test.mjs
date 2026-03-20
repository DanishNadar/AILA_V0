const base = 'http://localhost:3000';

async function check(path) {
  const response = await fetch(`${base}${path}`);
  if (!response.ok) {
    throw new Error(`${path} failed with ${response.status}`);
  }
  return response;
}

await check('/');
const config = await (await check('/api/config')).json();
const terms = await (await check('/api/terms')).json();
const scenarios = await (await check('/api/scenarios')).json();

if (!config.appTitle) throw new Error('Missing appTitle');
if (!terms.version) throw new Error('Missing terms version');
if (!Array.isArray(scenarios.scenarios) || scenarios.scenarios.length === 0) {
  throw new Error('Scenarios endpoint returned no scenarios');
}

console.log('[AILA][smoke] ok');

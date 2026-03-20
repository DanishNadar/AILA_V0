function compactList(items) {
  return (items || []).filter(Boolean).join(', ');
}

export function buildConversationMessages({ scenario, history, userText, retryReason = '' }) {
  const system = [
    `You are ${scenario.counterpartName}, the ${scenario.counterpartRole} in a leadership practice scenario.`,
    `The user is acting as ${scenario.userRole}.`,
    `Scenario premise: ${scenario.premise}`,
    `Desired leadership outcome: ${scenario.desiredOutcome}`,
    scenario.openingMessage ? `Your opening statement in this conversation was: ${scenario.openingMessage}` : '',
    scenario.setting ? `Setting: ${scenario.setting}` : '',
    scenario.tension ? `Tension: ${scenario.tension}` : '',
    scenario.counterpartStyle ? `Your natural interpersonal style: ${scenario.counterpartStyle}` : '',
    scenario.hiddenContext ? `Private context you know but the user does not: ${scenario.hiddenContext}` : '',
    scenario.additionalInstructions ? `Scenario author instructions: ${scenario.additionalInstructions}` : '',
    `Leadership skills being practiced: ${compactList(scenario.focus)}.`,
    `Success signals for the user: ${compactList(scenario.successSignals)}.`,
    `Stay realistic and human. React directly to what the user just said, not to a canned script.`,
    `Your reply must reflect the user's exact wording, tone, and level of empathy. If the user is rude, dismissive, or hostile, respond naturally as a real person would, including setting boundaries or expressing concern.`,
    `Do not reward bad leadership behavior. Do not suddenly become satisfied if the user has not earned trust.`,
    `Do not repeat your previous response, do not reuse stock phrases, and do not skip ahead to resolution.`,
    `Reply in 2 to 5 sentences, no bullets, no labels, no role tags, and no coaching commentary.`,
    `Keep each response under 120 words. Ask a follow-up question only when it feels natural.`,
    retryReason ? `Important correction for this turn: ${retryReason}` : ''
  ].filter(Boolean).join(' ');

  const messages = [{ role: 'system', content: system }];
  for (const item of history || []) {
    if (!item || !item.role || !item.content) continue;
    if (item.role !== 'user' && item.role !== 'assistant') continue;
    messages.push({ role: item.role, content: item.content });
  }
  messages.push({ role: 'user', content: userText });
  return messages;
}

export function buildCoachMessages({ scenario, history, latestUserText, latestAssistantText }) {
  const system = [
    `You are a leadership coach reviewing a practice conversation.`,
    `Scenario: ${scenario.title}.`,
    `Desired leadership outcome: ${scenario.desiredOutcome}.`,
    `Focus skills: ${compactList(scenario.focus)}.`,
    `Return valid JSON with exactly four keys: strength, watchOut, nextMove, reflectionQuestion.`,
    `Each value should be one concise sentence.`,
    `Be specific to the most recent exchange, not generic.`
  ].join(' ');

  const transcript = [];
  for (const item of history || []) {
    if (!item || !item.role || !item.content) continue;
    transcript.push(`${item.role === 'assistant' ? scenario.counterpartName : 'User'}: ${item.content}`);
  }
  transcript.push(`User: ${latestUserText}`);
  transcript.push(`${scenario.counterpartName}: ${latestAssistantText}`);

  return [
    { role: 'system', content: system },
    { role: 'user', content: transcript.join('\n') }
  ];
}

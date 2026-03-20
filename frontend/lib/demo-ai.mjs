export function demoConversationReply({ scenario, userText, history }) {
  const lower = userText.toLowerCase();
  const turn = (history || []).filter((item) => item.role === 'user').length + 1;

  if (lower.includes('help') || lower.includes('understand')) {
    return `${scenario.counterpartName ? scenario.counterpartName + ' here. ' : ''}I appreciate you slowing down and asking directly. From my side, the main issue is that I did not feel fully heard before the decision moved forward.`;
  }

  if (turn <= 1) {
    return `I hear what you're saying, but this situation has been frustrating for me. I need to know whether you really want to understand my experience or just move us forward quickly.`;
  }

  if (turn === 2) {
    return `A concrete example was the last meeting when I raised a concern and the conversation moved on before we explored it. That made me feel like input from my side was treated as secondary.`;
  }

  return `That response helps, especially because it feels more specific and accountable. If we keep going, I want to hear what will actually change next time.`;
}

export function demoCoachNote({ scenario }) {
  return {
    strength: `You are practicing ${scenario.focus?.[0] || 'leadership communication'} in a calm way.`,
    watchOut: 'Do not rush to solutions before the other person feels understood.',
    nextMove: 'Reflect back one concrete concern and ask what a better outcome would look like.',
    reflectionQuestion: 'What part of your response built trust, and what part may still feel managerial or distant?'
  };
}

export function demoTranscription() {
  return { text: 'I want to understand your perspective better. Can you tell me what felt off from your side?' };
}

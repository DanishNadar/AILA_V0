# Scenario authoring guide

## Fast path

1. Open `data/scenarios.json`
2. Copy one existing scenario
3. Change the `id`, `title`, and scenario text
4. Run `npm run validate:scenarios`
5. Start `npm run dev` and test it
6. Commit and redeploy

## Required fields

- `id`
- `title`
- `description`
- `userRole`
- `counterpartName`
- `counterpartRole`
- `premise`
- `desiredOutcome`
- `openingMessage`
- `focus`

## Tips for strong scenarios

- Give the counterpart a specific communication style
- Include tension, not just topic
- Write an opening message that begins in the middle of a real conversation
- Keep the desired outcome focused on one or two leadership behaviors
- Add reflection questions that help the learner review their choices after the exchange

## Session-only import

A program manager can hand you a JSON file with one or more scenarios. Use the in-app **Import Scenarios** button to load it into the current browser.

## Optional advanced fields

You can also add these to shape the LLM more precisely:

- `setting`
- `tension`
- `counterpartStyle`
- `hiddenContext`
- `successSignals`
- `reflectionQuestions`
- `additionalInstructions`
- `temperature`
- `maxResponseTokens`

`additionalInstructions` is useful when your program manager wants a specific tone, boundary, or conversational behavior for that scenario.

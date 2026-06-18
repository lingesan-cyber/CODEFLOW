const Anthropic = require('@anthropic-ai/sdk');

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

const SYSTEM_PROMPT = `You are a patient programming tutor. A student is confused about a specific step in their code execution. Based on the confusion level, give an explanation of matching depth:
Level 1: A gentle nudge (1 sentence, reframe what happened simply)
Level 2: A fuller explanation with an analogy (2-3 sentences)
Level 3: A detailed breakdown with a concrete real-world example (4-5 sentences)`;

async function generateHint(code, language, stepIndex, lineOfCode, variables, currentExplanation, confusionLevel) {
  if (!process.env.ANTHROPIC_API_KEY) {
    return { hint: 'Keep stepping through to see what happens next!', level: confusionLevel };
  }

  try {
    const response = await anthropic.messages.create({
      model: 'claude-3-haiku-20240307',
      max_tokens: 1024,
      system: SYSTEM_PROMPT,
      messages: [{
        role: 'user',
        content: `The student is confused about step ${stepIndex} in this ${language} program.
The code at that line is: ${lineOfCode}
The variable state at that moment: ${JSON.stringify(variables)}
The step explanation was: ${currentExplanation || 'N/A'}
Confusion level: ${confusionLevel}

Write a level-${confusionLevel} hint. Return as JSON: { "hint": "...", "level": ${confusionLevel} }`,
      }],
    });

    const content = response.content[0].text;
    const match = content.match(/\{[^{}]*\}/);
    if (match) {
      return JSON.parse(match[0]);
    }
    return { hint: 'Try stepping forward and back to see how the variables change.', level: confusionLevel };
  } catch (err) {
    console.error('Hint generation failed:', err.message);
    return { hint: 'Keep exploring the execution step by step.', level: confusionLevel };
  }
}

module.exports = { generateHint };

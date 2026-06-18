const { generateContentWithRetry } = require('./geminiHelper');

function minimizeTraceForAI(trace) {
  return trace.map(step => {
    const minimizedStep = {
      line: step.line,
      event: step.event
    };
    if (step.variables && step.variables.length > 0) {
      minimizedStep.vars = step.variables.map(v => `${v.name}=${v.value}`);
    }
    if (step.output) {
      minimizedStep.out = step.output;
    }
    return minimizedStep;
  });
}

const SYSTEM_PROMPT = `You are a patient programming tutor explaining code to an absolute beginner. For each execution step, write one clear, friendly sentence that explains what just happened in plain English — no jargon. Imagine you're talking to a 15-year-old who has never coded before. Use analogies where helpful (e.g. 'think of x as a box that stores...').'`;

async function generateExplanations(trace, language, code) {
  if (!process.env.GEMINI_API_KEY) {
    return trace.map(() => 'Explanation unavailable — AI service not configured.');
  }

  try {
    const minimizedTrace = minimizeTraceForAI(trace);
    const codeLines = code.split('\n');
    const optimizedCode = codeLines.length > 50 
      ? codeLines.slice(0, 50).join('\n') + '\n... [code truncated for length] ...'
      : code;

    const prompt = `${SYSTEM_PROMPT}

Here is a ${language} program that was executed:

\`\`\`
${optimizedCode}
\`\`\`

Here is the execution trace as a JSON array of steps. Each step has a line number, variables snapshot, and event type.

\`\`\`json
${JSON.stringify(minimizedTrace)}
\`\`\`

For each step, write ONE plain-English sentence explaining what just happened. Return the result as a JSON array of strings, in the same order as the steps. Example format: ["Step 1: The program started.", "Step 2: The variable x was created with value 5.", ...]`;

    const content = await generateContentWithRetry(prompt);
    
    const match = content.match(/\[[\s\S]*\]/);
    if (match) {
      const explanations = JSON.parse(match[0]);
      if (Array.isArray(explanations) && explanations.length === trace.length) {
        return explanations;
      }
    }

    return trace.map((_, i) => `Executed line ${trace[i].line}.`);
  } catch (err) {
    console.error('AI explanation generation failed completely:', err.message);
    return trace.map(() => "AI explanation service temporarily unavailable. Please try again in a few moments.");
  }
}

module.exports = { generateExplanations };

const { generateContentWithRetry } = require('./geminiHelper');

function getRelevantSnippet(code, errorLine) {
  const lines = code.split('\n');
  if (lines.length <= 20) return code;
  
  const start = Math.max(0, errorLine - 10);
  const end = Math.min(lines.length, errorLine + 10);
  
  const snippet = [];
  for (let i = start; i < end; i++) {
    const prefix = (i + 1) === errorLine ? '-> ' : '   ';
    snippet.push(`${prefix}${i + 1}: ${lines[i]}`);
  }
  return snippet.join('\n');
}

const SYSTEM_PROMPT = `You are a friendly programming teacher. When a student's code has an error, you explain WHAT went wrong, WHY it happened, and HOW to fix it — in simple, encouraging language. Never say 'syntax error' or use technical jargon without immediately explaining it. Keep responses under 80 words per section.`;

async function explainError(code, language, errorMessage, errorLine, variables) {
  if (!process.env.GEMINI_API_KEY) {
    return null;
  }

  const VAR_JSON = variables ? JSON.stringify(variables) : '{}';

  try {
    const relevantCode = getRelevantSnippet(code, errorLine || 1);

    const prompt = `${SYSTEM_PROMPT}

The student wrote this ${language} code:
\`\`\`${language}
${relevantCode}
\`\`\`

It crashed at line ${errorLine} with this error:
${errorMessage}

The variable state just before the crash was:
${VAR_JSON}

Explain what went wrong, why, and how to fix it. Return as JSON: { "what": "...", "why": "...", "howToFix": "...", "encouragement": "..." }`;

    const content = await generateContentWithRetry(prompt);
    
    const match = content.match(/\{[^{}]*\}/);
    if (match) {
      return JSON.parse(match[0]);
    }
    return null;
  } catch (err) {
    console.error('AI error explanation failed completely:', err.message);
    return {
      what: "AI explanation service temporarily unavailable.",
      why: "The AI service is currently experiencing extremely high demand.",
      howToFix: "Please try running your code again in a few moments.",
      encouragement: "Keep programming! Temporary connection blips are common and won't stop you from learning."
    };
  }
}

module.exports = { explainError };

export function findPredictionDivergence(userPrediction, trace) {
  if (!userPrediction || !userPrediction.trim()) {
    const actualOutput = extractOutputLines(trace);
    return {
      isCorrect: false,
      divergedAtStep: null,
      divergedAtLine: null,
      predictedOutput: '',
      actualOutput: actualOutput.join('\n'),
      diffSummary: 'No prediction was provided.',
    };
  }

  const predictedLines = userPrediction.split('\n').map(l => l.trim()).filter(l => l);
  const actualLines = extractOutputLines(trace);

  const predictedOutput = predictedLines.join('\n');
  const actualOutput = actualLines.join('\n');

  // Check exact match (ignoring trailing whitespace)
  if (predictedOutput === actualOutput) {
    return {
      isCorrect: true,
      divergedAtStep: null,
      divergedAtLine: null,
      predictedOutput,
      actualOutput,
      diffSummary: 'Your prediction was exactly right!',
    };
  }

  // Find first divergence
  let divergedAtStep = null;
  let divergedAtLine = null;

  let outputStepIndex = 0;
  for (let i = 0; i < trace.length; i++) {
    if (trace[i].output && trace[i].output.trim()) {
      const actualLine = trace[i].output.trim();
      const predictedLine = predictedLines[outputStepIndex] || '';

      if (actualLine !== predictedLine) {
        divergedAtStep = i;
        divergedAtLine = trace[i].line;
        break;
      }
      outputStepIndex++;
    }
  }

  if (divergedAtStep === null && predictedLines.length > actualLines.length) {
    divergedAtStep = trace.length - 1;
    divergedAtLine = trace[trace.length - 1]?.line || 0;
  }

  const diffSummary = divergedAtStep !== null
    ? `Your prediction differed from reality at step ${divergedAtStep + 1} (line ${divergedAtLine}).`
    : 'Your prediction matches the actual output.';

  return {
    isCorrect: false,
    divergedAtStep,
    divergedAtLine,
    predictedOutput,
    actualOutput,
    diffSummary,
  };
}

function extractOutputLines(trace) {
  if (!trace) return [];
  const lines = [];
  for (const step of trace) {
    if (step.output && step.output.trim()) {
      lines.push(step.output.trim());
    }
  }
  return lines;
}

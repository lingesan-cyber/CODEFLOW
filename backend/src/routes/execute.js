const express = require('express');
const { spawn } = require('child_process');
const path = require('path');
const { sanitizeCode } = require('../utils/sanitize');
const { traceJavaScript } = require('../tracers/javascript/tracer');
const { traceC } = require('../tracers/c/tracer');
const { traceCpp } = require('../tracers/cpp/tracer');
const { traceJava } = require('../tracers/java/tracer');
const { generateExplanations } = require('../ai/explanationGenerator');
const { explainError } = require('../ai/errorExplainer');

const router = express.Router();

function getTimeout(language) {
  const envKey = `TIMEOUT_${language.toUpperCase()}`;
  return parseInt(process.env[envKey] || '5000');
}

function tracePython(code) {
  return new Promise((resolve, reject) => {
    const tracerPath = path.join(__dirname, '..', 'tracers', 'python', 'tracer.py');
    const pythonCmd = process.platform === 'win32' ? 'python' : 'python3';
    const proc = spawn(pythonCmd, [tracerPath], {
      timeout: getTimeout('python'),
      stdio: ['pipe', 'pipe', 'pipe'],
    });

    let stdout = '';
    let stderr = '';

    proc.stdout.on('data', (data) => { stdout += data.toString(); });
    proc.stderr.on('data', (data) => { stderr += data.toString(); });

    proc.on('close', (code) => {
      if (code !== 0 && !stdout) {
        resolve([{
          line: 0, variables: [], callStack: [{ funcName: '__main__', line: 0 }],
          output: null, event: 'exception',
          error: stderr || 'Python process exited with code ' + code,
          explanation: '',
        }]);
        return;
      }
      try {
        const trace = JSON.parse(stdout);
        resolve(trace);
      } catch (parseErr) {
        resolve([{
          line: 0, variables: [], callStack: [{ funcName: '__main__', line: 0 }],
          output: null, event: 'exception',
          error: 'Failed to parse Python trace: ' + (stderr || parseErr.message),
          explanation: '',
        }]);
      }
    });

    proc.on('error', (err) => {
      resolve([{
        line: 0, variables: [], callStack: [{ funcName: '__main__', line: 0 }],
        output: null, event: 'exception',
        error: 'Python execution failed: ' + err.message,
        explanation: '',
      }]);
    });

    proc.stdin.write(code);
    proc.stdin.end();

    // Timeout handling
    const timer = setTimeout(() => {
      proc.kill('SIGKILL');
      resolve([{
        line: 0, variables: [], callStack: [{ funcName: '__main__', line: 0 }],
        output: null, event: 'exception',
        error: 'Execution timed out after ' + getTimeout('python') / 1000 + ' seconds.',
        explanation: '',
      }]);
    }, getTimeout('python') + 1000);

    proc.on('close', () => clearTimeout(timer));
  });
}

router.post('/execute', async (req, res) => {
  const { code, language } = req.body;

  if (!code || !language) {
    return res.status(400).json({ success: false, error: 'Missing code or language.' });
  }

  if (!['python', 'java', 'c', 'cpp', 'javascript'].includes(language)) {
    return res.status(400).json({ success: false, error: `Unsupported language: ${language}` });
  }

  const sanitized = sanitizeCode(code, language);
  if (!sanitized.valid) {
    return res.status(400).json({ success: false, error: sanitized.error });
  }

  let trace;

  try {
    switch (language) {
      case 'python':
        trace = await tracePython(code);
        break;
      case 'javascript':
        trace = traceJavaScript(code);
        break;
      case 'c':
        trace = traceC(code);
        break;
      case 'cpp':
        trace = traceCpp(code);
        break;
      case 'java':
        trace = traceJava(code);
        break;
    }

    const hasError = trace.some(s => s.event === 'exception');
    const errorStep = trace.find(s => s.event === 'exception');

    // Generate AI explanations in the background (don't block response)
    let explanations = null;
    let errorExplanation = null;

    try {
      if (!hasError) {
        explanations = await generateExplanations(trace, language, code);
      } else {
        errorExplanation = await explainError(
          code, language, errorStep?.error, errorStep?.line, errorStep?.variables
        );
      }
    } catch (aiErr) {
      console.error('AI generation error:', aiErr.message);
    }

    res.json({
      success: !hasError,
      trace,
      error: errorStep?.error || null,
      explanations,
      errorExplanation,
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      error: 'Execution engine error: ' + err.message,
    });
  }
});

module.exports = router;

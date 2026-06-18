const vm = require('vm');

class JavaScriptTracer {
  constructor() {
    this.steps = [];
    this.prevVars = {};
    this.callStack = [{ funcName: '__main__', line: 0 }];
    this.output = [];
    this.lastLine = 0;
  }

  instrument(code) {
    // Convert let/const to var to avoid TDZ (temporal dead zone) ReferenceErrors during variable snapshots.
    const codeWithVar = code.replace(/("(\\.|[^"])*"|'(\\.|[^'])*'|`(\\.|[^`])*`|\/\/.*|\/\*[\s\S]*?\*\/)|\b(let|const)\b/g, (match, group1) => {
      if (group1) return match;
      return 'var';
    });

    const lines = codeWithVar.split('\n');
    const instrumented = [];

    for (let i = 0; i < lines.length; i++) {
      const lineNum = i + 1;
      const trimmed = lines[i].trim();

      if (!trimmed || trimmed.startsWith('//') || trimmed.startsWith('/*') || trimmed.startsWith('*')) {
        instrumented.push(lines[i]);
        continue;
      }

      const traceCall = `__trace(${lineNum});`;
      const indent = lines[i].match(/^\s*/)[0];

      // Skip lines that start control blocks, function headers, or brackets to prevent syntax issues.
      if (trimmed.startsWith('function') || trimmed.endsWith('{') || trimmed.endsWith('}') || trimmed.startsWith('}') || trimmed.startsWith('for') || trimmed.startsWith('if') || trimmed.startsWith('else') || trimmed.startsWith('while')) {
        instrumented.push(lines[i]);
      } else {
        instrumented.push(`${indent}${traceCall} ${lines[i].slice(indent.length)}`);
      }
    }

    return instrumented.join('\n');
  }

  run(code) {
    const instrumented = this.instrument(code);
    const wrappedCode = `
      function __trace(line) {
        __tracer.recordStep(line);
      }

      const console = {
        log: (...args) => {
          const str = args.map(a => typeof a === 'object' ? JSON.stringify(a) : String(a)).join(' ');
          __tracer.output.push({ text: str, line: __tracer.lastLine });
        }
      };

      ${instrumented}
    `;

    const context = vm.createContext({
      __tracer: this,
    });
    this._context = context;

    try {
      vm.runInContext(wrappedCode, context, { timeout: 5000 });
      this.recordStep(this.lastLine, 'return');
    } catch (err) {
      const errorLine = err.stack?.match(/:(\d+):/)?.[1];
      this.steps.push({
        line: parseInt(errorLine) || this.lastLine,
        variables: this.getVariableSnapshot(context),
        callStack: [...this.callStack],
        output: this.output.length > 0 ? this.output.map(o => o.text).join('\n') : null,
        event: 'exception',
        error: `${err.name}: ${err.message}`,
        explanation: '',
      });
    }

    return this.steps;
  }

  recordStep(line, eventType = 'line') {
    this.lastLine = line;
    const output = this.output.length > 0 ? this.output.map(o => o.text).join('\n') : null;
    this.output = [];

    const callStack = [];
    const err = new Error();
    const stackLines = err.stack.split('\n');
    for (let i = 2; i < stackLines.length; i++) {
      const match = stackLines[i].match(/at\s+(\w+)\s+\(evalmachine\.<anonymous>:(\d+):/);
      const mainMatch = stackLines[i].match(/evalmachine\.<anonymous>:(\d+):/);
      if (match) {
        const funcName = match[1];
        const rawLine = parseInt(match[2]);
        if (funcName !== '__trace' && funcName !== 'recordStep') {
          callStack.push({ funcName, line: Math.max(1, rawLine - 12) });
        }
      } else if (mainMatch) {
        const rawLine = parseInt(mainMatch[1]);
        callStack.push({ funcName: '__main__', line: Math.max(1, rawLine - 12) });
      }
    }

    if (callStack.length === 0) {
      callStack.push({ funcName: '__main__', line });
    }

    const step = {
      line,
      variables: this.getVariableSnapshot(this._context || {}),
      callStack: callStack,
      output,
      event: eventType,
      explanation: '',
    };

    this.steps.push(step);
  }

  getVariableSnapshot(context) {
    const vars = [];
    const keys = Object.keys(context).filter(k => !k.startsWith('__') && k !== 'console');

    for (const name of keys) {
      const val = context[name];
      if (typeof val === 'function') continue;

      let value, type;
      if (val === null || val === undefined) {
        value = null;
        type = 'null';
      } else if (Array.isArray(val)) {
        value = val;
        type = 'list';
      } else if (typeof val === 'object') {
        value = val;
        type = 'object';
      } else {
        value = val;
        type = typeof val;
      }

      const prev = this.prevVars[name];
      const isNew = prev === undefined;
      const isChanged = prev !== undefined && JSON.stringify(prev) !== JSON.stringify(value);

      vars.push({ name, value, type, scope: 'global', isNew, isChanged });
      this.prevVars[name] = value;
    }

    return vars;
  }
}

function traceJavaScript(code) {
  const tracer = new JavaScriptTracer();
  return tracer.run(code);
}

module.exports = { traceJavaScript };

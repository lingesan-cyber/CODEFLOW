const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const TIMEOUT = 8000;
const TEMP_DIR = path.join(__dirname, '..', '..', '..', 'temp');

function traceJava(code) {
  let className = 'Main';
  const publicClassMatch = code.match(/public\s+class\s+(\w+)/);
  if (publicClassMatch) {
    className = publicClassMatch[1];
  } else {
    const classMatch = code.match(/class\s+(\w+)/);
    if (classMatch) {
      className = classMatch[1];
    }
  }

  const sourceFile = path.join(TEMP_DIR, `${className}.java`);

  try {
    const lines = code.split('\n');
    const instrumentedLines = [];
    const braceStack = [];

    for (let i = 0; i < lines.length; i++) {
      const lineNum = i + 1;
      let line = lines[i];
      const trimmed = line.trim();

      // Skip commented/blank lines
      if (!trimmed || trimmed.startsWith('//') || trimmed.startsWith('/*') || trimmed.startsWith('*')) {
        instrumentedLines.push(line);
        continue;
      }

      // Skip class headers, packages, imports, and method declarations
      if (trimmed.startsWith('import ') || trimmed.startsWith('package ') || trimmed.includes('class ') || trimmed.includes('interface ') ||
          trimmed.startsWith('public ') || trimmed.startsWith('private ') || trimmed.startsWith('protected ') ||
          trimmed.startsWith('static ') || trimmed.startsWith('void ')) {
        instrumentedLines.push(line);
        continue;
      }

      // Skip lone braces
      if (trimmed === '}' || trimmed === '{' || trimmed.startsWith('}') || trimmed.startsWith('{')) {
        instrumentedLines.push(line);
        continue;
      }

      // Skip control flow statements but manage brace-less blocks
      const isControlFlow = trimmed.startsWith('for') || trimmed.startsWith('if') || trimmed.startsWith('else') || trimmed.startsWith('while') || trimmed.startsWith('do') || trimmed.startsWith('switch') || trimmed.startsWith('try') || trimmed.startsWith('catch') || trimmed.startsWith('finally');

      if (isControlFlow) {
        if (!trimmed.endsWith('{')) {
          line = line + ' {';
          braceStack.push(true);
        }
        instrumentedLines.push(line);
        continue;
      }

      // Executable statement!
      const indent = lines[i].match(/^\s*/)[0];
      let traceCall = `__traceLine(${lineNum}); `;

      const decMatch = trimmed.match(/^(int|double|float|boolean|char|String)\s+(\w+)\s*=\s*(.+);/);
      if (decMatch) {
        const varName = decMatch[2];
        traceCall += `${trimmed} __traceVar("${varName}", ${varName});`;
        line = `${indent}${traceCall}`;
      } else {
        const assignMatch = trimmed.match(/^(\w+)\s*([+\-*\/%]?=)\s*([^;]+);/);
        const incDecMatch = trimmed.match(/^(\w+)(\+\+|--);/);
        
        if (assignMatch) {
          const varName = assignMatch[1];
          traceCall += `${trimmed} __traceVar("${varName}", ${varName});`;
          line = `${indent}${traceCall}`;
        } else if (incDecMatch) {
          const varName = incDecMatch[1];
          traceCall += `${trimmed} __traceVar("${varName}", ${varName});`;
          line = `${indent}${traceCall}`;
        } else {
          line = `${indent}${traceCall}${trimmed}`;
        }
      }

      while (braceStack.length > 0) {
        braceStack.pop();
        line = line + ' }';
      }

      instrumentedLines.push(line);
    }

    const instrumentedUserCode = instrumentedLines.join('\n');
    const lastBraceIndex = instrumentedUserCode.lastIndexOf('}');
    if (lastBraceIndex === -1) {
      throw new Error("Invalid Java code: Missing closing class brace '}'.");
    }

    const helpers = `
    static void __traceLine(int line) {
        StackTraceElement[] stack = Thread.currentThread().getStackTrace();
        StringBuilder sb = new StringBuilder();
        for (int i = 2; i < stack.length; i++) {
            StackTraceElement elem = stack[i];
            String methodName = elem.getMethodName();
            if (methodName.equals("__traceLine") || methodName.equals("__traceVar") || methodName.equals("getStackTrace")) {
                continue;
            }
            sb.append(methodName).append(":").append(elem.getLineNumber()).append(",");
        }
        System.out.print("__trace_line:" + line + ":" + sb.toString() + "\\n");
    }
    static void __traceVar(String name, Object val) {
        System.out.print("__trace_var:" + name + "=" + val + "\\n");
    }
    static void __traceVar(String name, int val) {
        System.out.print("__trace_var:" + name + "=" + val + "\\n");
    }
    static void __traceVar(String name, double val) {
        System.out.print("__trace_var:" + name + "=" + val + "\\n");
    }
    static void __traceVar(String name, boolean val) {
        System.out.print("__trace_var:" + name + "=" + val + "\\n");
    }
    static void __traceVar(String name, char val) {
        System.out.print("__trace_var:" + name + "=" + val + "\\n");
    }
`;

    const finalCode = instrumentedUserCode.slice(0, lastBraceIndex) + helpers + instrumentedUserCode.slice(lastBraceIndex);
    fs.writeFileSync(sourceFile, finalCode);

    // Compile
    try {
      execSync(`javac ${className}.java`, { timeout: TIMEOUT, cwd: TEMP_DIR });
    } catch (compileErr) {
      return [{
        line: 0,
        variables: [],
        callStack: [{ funcName: '__main__', line: 0 }],
        output: null,
        event: 'exception',
        error: `Compilation error: ${compileErr.stderr?.toString() || compileErr.message}`,
        explanation: '',
      }];
    }

    // Run
    const runOutput = execSync(`java ${className}`, {
      timeout: TIMEOUT,
      cwd: TEMP_DIR,
      input: '',
    });

    const trace = parseJavaOutput(runOutput.toString(), code);
    return trace;

  } catch (err) {
    return [{
      line: 0,
      variables: [],
      callStack: [{ funcName: '__main__', line: 0 }],
      output: null,
      event: 'exception',
      error: `Runtime error: ${err.message}`,
      explanation: '',
    }];
  } finally {
    try {
      if (fs.existsSync(sourceFile)) fs.unlinkSync(sourceFile);
      const classFile = path.join(TEMP_DIR, `${className}.class`);
      if (fs.existsSync(classFile)) fs.unlinkSync(classFile);
    } catch {}
  }
}

function parseJavaOutput(output, code) {
  const steps = [];
  const lines = output.split('\r\n').join('\n').split('\n');
  let currentStep = null;
  const activeVars = {};
  const prevVars = {};

  function finalizeStep(step) {
    if (!step) return;
    
    step.variables = [];
    for (const name in activeVars) {
      const { value, type } = activeVars[name];
      const prev = prevVars[name];
      const isNew = prev === undefined;
      const isChanged = prev !== undefined && JSON.stringify(prev) !== JSON.stringify(value);
      
      step.variables.push({
        name,
        value,
        type,
        scope: 'local',
        isNew,
        isChanged
      });
      prevVars[name] = value;
    }
    steps.push(step);
  }

  for (let line of lines) {
    line = line.trim();
    if (!line) continue;

    if (line.startsWith('__trace_line:')) {
      const firstColon = line.indexOf(':');
      const secondColon = line.indexOf(':', firstColon + 1);
      const lineNum = parseInt(line.substring(firstColon + 1, secondColon));
      const stackStr = line.substring(secondColon + 1);
      
      const callStack = [];
      if (stackStr.trim()) {
        const frames = stackStr.split(',').filter(f => f.trim());
        for (const frame of frames) {
          const frameColon = frame.lastIndexOf(':');
          if (frameColon !== -1) {
            const funcName = frame.substring(0, frameColon);
            const frameLine = parseInt(frame.substring(frameColon + 1));
            callStack.push({ funcName, line: frameLine || lineNum });
          } else {
            callStack.push({ funcName: frame, line: lineNum });
          }
        }
      }
      if (callStack.length === 0) {
        callStack.push({ funcName: 'main', line: lineNum });
      }

      if (currentStep) {
        finalizeStep(currentStep);
      }
      
      currentStep = {
        line: lineNum,
        variables: [],
        callStack: callStack,
        output: null,
        event: 'line',
        explanation: '',
      };
    } else if (line.startsWith('__trace_var:')) {
      const match = line.match(/^__trace_var:(\w+)=(.*)$/);
      if (match && currentStep) {
        const name = match[1];
        const rawValue = match[2];
        let value = rawValue;
        let type = 'int';

        if (rawValue === 'true' || rawValue === 'false') {
          value = rawValue === 'true';
          type = 'bool';
        } else if (!isNaN(rawValue)) {
          value = Number(rawValue);
          type = 'number';
        }

        activeVars[name] = { value, type };
      }
    } else {
      // It is program output!
      if (currentStep) {
        if (currentStep.output) {
          currentStep.output += '\n' + line;
        } else {
          currentStep.output = line;
        }
      }
    }
  }

  if (currentStep) {
    finalizeStep(currentStep);
  }

  if (steps.length > 0) {
    const lastStep = steps[steps.length - 1];
    steps.push({
      line: lastStep.line,
      variables: lastStep.variables,
      callStack: lastStep.callStack,
      output: null,
      event: 'return',
      explanation: '',
    });
  } else {
    // Fallback
    steps.push({
      line: 1,
      variables: [],
      callStack: [{ funcName: 'main', line: 1 }],
      output: output.trim() || null,
      event: 'return',
      explanation: '',
    });
  }

  return steps;
}

module.exports = { traceJava };

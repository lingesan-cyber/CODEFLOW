const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const TIMEOUT = 5000;
const TEMP_DIR = path.join(__dirname, '..', '..', '..', 'temp');

function traceCpp(code) {
  const id = uuidv4().slice(0, 8);
  const sourceFile = path.join(TEMP_DIR, `code_${id}.cpp`);
  const binaryFile = path.join(TEMP_DIR, process.platform === 'win32' ? `prog_${id}.exe` : `prog_${id}`);

  try {
    // Append constructor to disable stdout/stderr and iostream buffering
    const unbufferedCode = code + `\n\n#include <iostream>\n#include <cstdio>\nextern "C" {\n    __attribute__((constructor)) void __disable_buffering() {\n        std::setbuf(stdout, NULL);\n        std::setbuf(stderr, NULL);\n        std::cout.setf(std::ios::unitbuf);\n        std::cerr.setf(std::ios::unitbuf);\n    }\n}\n`;
    fs.writeFileSync(sourceFile, unbufferedCode);

    // Compile C++ code
    try {
      execSync(`g++ -g -o "${binaryFile}" "${sourceFile}"`, { timeout: TIMEOUT, cwd: TEMP_DIR });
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

    // Generate breakpoints
    const lines = code.split('\n');
    const bps = [];
    for (let i = 0; i < lines.length; i++) {
      const trimmed = lines[i].trim();
      if (trimmed && !trimmed.startsWith('//') && !trimmed.startsWith('/*') && !trimmed.startsWith('*') && !trimmed.startsWith('#include') && !trimmed.startsWith('#define') && !trimmed.startsWith('using') && !trimmed.startsWith('}')) {
        bps.push(i + 1);
      }
    }

    // Create GDB command file with END_HIT markers and backtrace
    let gdbScript = `set pagination off\nset confirm off\n`;
    for (const b of bps) {
      gdbScript += `break ${b}\ncommands\n  silent\n  printf "HIT: %d\\n", ${b}\n  backtrace 5\n  info locals\n  printf "END_HIT\\n"\n  continue\nend\n\n`;
    }
    gdbScript += `run\nquit\n`;

    const gdbScriptFile = path.join(TEMP_DIR, `gdb_${id}.txt`);
    fs.writeFileSync(gdbScriptFile, gdbScript);

    // Run GDB (stdout contains both breakpoint hits and program output)
    const gdbOutput = execSync(`gdb -batch -x "${gdbScriptFile}" "${binaryFile}"`, {
      timeout: TIMEOUT,
      cwd: TEMP_DIR,
      maxBuffer: 10 * 1024 * 1024,
    });

    const trace = parseGdbOutput(gdbOutput.toString(), code);
    return trace;

  } catch (err) {
    return [{
      line: 0,
      variables: [],
      callStack: [{ funcName: '__main__', line: 0 }],
      output: null,
      event: 'exception',
      error: `Execution error: ${err.message}`,
      explanation: '',
    }];
  } finally {
    // Cleanup
    try {
      if (fs.existsSync(sourceFile)) fs.unlinkSync(sourceFile);
      if (fs.existsSync(binaryFile)) fs.unlinkSync(binaryFile);
      const gdbScriptFile = path.join(TEMP_DIR, `gdb_${id}.txt`);
      if (fs.existsSync(gdbScriptFile)) fs.unlinkSync(gdbScriptFile);
    } catch {}
  }
}

function parseGdbOutput(output, code) {
  const steps = [];
  const lines = output.split('\n');
  let currentStep = null;
  let inVariablesScope = false;
  let currentCallStack = [];
  let prevVars = {};
  const consoleLines = [];

  // Parse GDB output via state machine
  for (let line of lines) {
    line = line.trim();
    if (!line) continue;

    if (line.startsWith('HIT:')) {
      const match = line.match(/HIT:\s*(\d+)/);
      if (match) {
        const lineNum = parseInt(match[1]);
        if (currentStep) {
          steps.push(currentStep);
        }
        currentStep = {
          line: lineNum,
          variables: [],
          callStack: [],
          output: null,
          event: 'line',
          explanation: '',
        };
        inVariablesScope = true;
        currentCallStack = [];
      }
    } else if (line === 'END_HIT') {
      if (currentStep) {
        const userStack = currentCallStack.filter(frame => frame.funcName !== '__disable_buffering' && frame.funcName !== '__do_global_ctors' && frame.funcName !== 'mainCRTStartup' && frame.funcName !== '__register_frame_info');
        if (userStack.length === 0 && currentStep.line > 0) {
          userStack.push({ funcName: 'main', line: currentStep.line });
        }
        currentStep.callStack = userStack;
      }
      inVariablesScope = false;
    } else if (inVariablesScope && currentStep) {
      if (line.startsWith('#')) {
        const match = line.match(/#\d+\s+(?:0x[0-9a-fA-F]+\s+in\s+)?(\w+)\s*\([^)]*\)\s*at\s+.*?:(\d+)/);
        if (match) {
          const funcName = match[1];
          const frameLine = parseInt(match[2]);
          currentCallStack.push({ funcName, line: frameLine });
        } else {
          const fallbackMatch = line.match(/#\d+\s+(?:0x[0-9a-fA-F]+\s+in\s+)?(\w+)/);
          if (fallbackMatch) {
            currentCallStack.push({ funcName: fallbackMatch[1], line: currentStep.line });
          }
        }
      } else if (line !== 'No locals.' && line !== 'No arguments.' && line.includes('=')) {
        const match = line.match(/^(\w+)\s*=\s*(.+)$/);
        if (match) {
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

          const prev = prevVars[name];
          const isNew = prev === undefined;
          const isChanged = prev !== undefined && JSON.stringify(prev) !== JSON.stringify(value);

          currentStep.variables.push({
            name,
            value,
            type,
            scope: 'local',
            isNew,
            isChanged
          });
          prevVars[name] = value;
        }
      }
    } else {
      // It is program output! Filter out system/debugger lines
      if (line.startsWith('Breakpoint') || line.startsWith('[New Thread') || line.startsWith('[Thread') || line.startsWith('[Inferior') || line.startsWith('warning:') || line.startsWith('Reading symbols from')) {
        continue;
      }
      consoleLines.push(line);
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
    steps.push(currentStep);
  }

  const filteredSteps = steps.filter(step => {
    return !step.callStack.some(frame => frame.funcName === '__disable_buffering' || frame.funcName === '__do_global_ctors');
  });

  if (filteredSteps.length > 0) {
    // Append standard return step
    const lastStep = filteredSteps[filteredSteps.length - 1];
    filteredSteps.push({
      line: lastStep.line,
      variables: lastStep.variables,
      callStack: lastStep.callStack,
      output: null,
      event: 'return',
      explanation: '',
    });
  } else {
    // Fallback if no breakpoints hit
    filteredSteps.push({
      line: 1,
      variables: [],
      callStack: [{ funcName: 'main', line: 1 }],
      output: consoleLines.join('\n') || null,
      event: 'return',
      explanation: '',
    });
  }

  return filteredSteps;
}

module.exports = { traceCpp };

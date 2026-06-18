import sys
import json
import types
import traceback

class CodeFlowTracer:
    def __init__(self):
        self.steps = []
        self.current_output = []
        self.user_globals = {"__builtins__": __builtins__}
        self.user_locals = {}
        self.prev_vars = {}
        self.last_line = 0
        self.ignore_internal = True
        self.user_code_started = False

    def get_variables_snapshot(self, locals_dict, globals_dict, scope="local"):
        snapshot = []
        keys = set(list(locals_dict.keys()) + list(globals_dict.keys()))

        for name in keys:
            if name.startswith("__") and name.endswith("__"):
                continue
            if name == "CodeFlowTracer" or name == "self":
                continue

            val = locals_dict.get(name, globals_dict.get(name))
            if val is None:
                continue

            is_function = isinstance(val, (types.FunctionType, types.BuiltinFunctionType, types.MethodType, types.LambdaType, types.GeneratorType))
            if is_function:
                continue

            is_module = isinstance(val, types.ModuleType)
            if is_module:
                continue

            is_class = isinstance(val, type)
            if is_class:
                continue

            vtype = type(val).__name__
            if vtype == "str":
                value = str(val)
            elif vtype == "int" or vtype == "float":
                value = val
            elif vtype == "bool":
                value = val
            elif vtype == "NoneType":
                value = None
                vtype = "null"
            elif vtype == "list":
                value = val
                vtype = "list"
            elif vtype == "dict":
                value = val
                vtype = "object"
            elif vtype == "tuple":
                value = list(val)
                vtype = "list"
            else:
                value = str(val)

            in_globals = name in globals_dict and name not in locals_dict
            scope_label = "global" if in_globals else "local"

            prev = self.prev_vars.get(name)
            is_new = prev is None
            is_changed = prev is not None and prev != value

            snapshot.append({
                "name": name,
                "value": value,
                "type": vtype,
                "scope": scope_label,
                "isNew": is_new,
                "isChanged": is_changed,
            })
            self.prev_vars[name] = value

        return snapshot

    def get_call_stack(self):
        stack = []
        frames = traceback.extract_stack()
        user_frames = [f for f in frames if (f.filename == "<user_code>" or not f.filename.startswith("<")) and "tracer.py" not in f.filename]
        for frame in user_frames[-10:]:
            stack.append({"funcName": frame.name, "line": frame.lineno})
        return stack

    def trace_calls(self, frame, event, arg):
        if event == 'call':
            code = frame.f_code
            filename = code.co_filename
            if filename == '<user_code>':
                return self.trace_lines
        return None

    def trace_lines(self, frame, event, arg):
        if event == 'line':
            line_no = frame.f_lineno
            self.user_locals = frame.f_locals
            self.user_globals = frame.f_globals
            self.record_step(line_no, event_type="line")
            self.last_line = line_no
        elif event == 'return':
            self.record_step(frame.f_lineno, event_type="return")
        return self.trace_lines

    def record_step(self, line_no, event_type="line"):
        output = None
        if self.current_output:
            output = "".join(self.current_output)
            self.current_output = []

        variables = self.get_variables_snapshot(self.user_locals, self.user_globals)
        call_stack = self.get_call_stack()

        step = {
            "line": line_no,
            "variables": variables,
            "callStack": call_stack,
            "output": output,
            "event": event_type,
            "explanation": ""
        }
        self.steps.append(step)

    def run(self, code):
        sys.stdout.flush()
        sys.settrace(self.trace_calls)

        original_stdout = sys.stdout
        original_stderr = sys.stderr

        try:
            compiled = compile(code, '<user_code>', 'exec')
            redirected_stdout = RedirectStdout(self)
            sys.stdout = redirected_stdout
            sys.stderr = redirected_stdout
            exec(compiled, self.user_globals)
            self.record_step(self.last_line, event_type="return")
        except Exception as e:
            output = None
            if self.current_output:
                output = "".join(self.current_output)
                self.current_output = []
            tb = traceback.extract_tb(sys.exc_info()[2])
            error_line = tb[-1].lineno if tb else 0
            self.steps.append({
                "line": error_line,
                "variables": self.get_variables_snapshot(self.user_locals, self.user_globals),
                "callStack": self.get_call_stack(),
                "output": output,
                "event": "exception",
                "error": f"{type(e).__name__}: {str(e)}",
                "explanation": ""
            })
        finally:
            sys.settrace(None)
            sys.stdout = original_stdout
            sys.stderr = original_stderr


class RedirectStdout:
    def __init__(self, tracer):
        self.tracer = tracer
        self.buffer = ""

    def write(self, text):
        self.buffer += text
        if text == "\n" or text.endswith("\n"):
            self.tracer.current_output.append(self.buffer)
            self.buffer = ""

    def flush(self):
        if self.buffer:
            self.tracer.current_output.append(self.buffer)
            self.buffer = ""


if __name__ == "__main__":
    code = sys.stdin.read()
    tracer = CodeFlowTracer()
    tracer.run(code)
    print(json.dumps(tracer.steps))

const DANGEROUS_PATTERNS = {
  python: [
    /\b(import\s+os|import\s+subprocess|import\s+socket|import\s+shutil|import\s+sys|import\s+ctypes|import\s+multiprocessing|from\s+os|from\s+subprocess|from\s+socket|__import__|exec\s*\(|eval\s*\(|open\s*\(|__builtins__)\b/,
  ],
  javascript: [
    /\b(require\s*\(|process\.|global\.|__dirname|__filename|child_process|fs\.|net\.|cluster\.|spawn|exec\s*\(|eval\s*\(|Function\s*\(|import\s+(\w+\s+from\s+)?['"]|\bmodule\.exports)\b/,
  ],
  java: [
    /\b(Runtime\.getRuntime|ProcessBuilder|File\s*\(|FileOutputStream|FileInputStream|Socket|ServerSocket|ClassLoader|MethodHandle)\b/,
  ],
  c: [
    /\b(system\s*\(|exec\s*\(|fork\s*\(|popen\s*\(|dlopen\s*\()/,
  ],
  cpp: [
    /\b(system\s*\(|exec\s*\(|fork\s*\(|popen\s*\(|dlopen\s*\()/,
  ],
};

const MAX_LINES = 200;
const MAX_CHARS = 8000;

function sanitizeCode(code, language) {
  if (!code || typeof code !== 'string') {
    return { valid: false, error: 'No code provided.' };
  }

  const lines = code.split('\n');
  if (lines.length > MAX_LINES) {
    return { valid: false, error: `Code exceeds ${MAX_LINES} lines (${lines.length} lines). Please shorten your code.` };
  }
  if (code.length > MAX_CHARS) {
    return { valid: false, error: `Code exceeds ${MAX_CHARS} characters (${code.length} chars). Please shorten your code.` };
  }

  const patterns = DANGEROUS_PATTERNS[language];
  if (patterns) {
    for (const pattern of patterns) {
      if (pattern.test(code)) {
        return { valid: false, error: 'Code contains unsafe operations (file/network/system access) which are not allowed in CodeFlow.' };
      }
    }
  }

  return { valid: true };
}

module.exports = { sanitizeCode };

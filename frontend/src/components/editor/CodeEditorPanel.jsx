import React from 'react';
import Editor from '@monaco-editor/react';

const LANGUAGE_MAP = {
  python: 'python',
  java: 'java',
  c: 'c',
  cpp: 'cpp',
  javascript: 'javascript',
};

const THEME = {
  base: 'vs-dark',
  inherit: true,
  rules: [
    { token: 'comment', foreground: '6B7280' },
    { token: 'keyword', foreground: '0D9488' },
    { token: 'string', foreground: 'F59E0B' },
    { token: 'number', foreground: '3B82F6' },
    { token: 'type', foreground: '8B5CF6' },
    { token: 'function', foreground: '14B8A6' },
  ],
  colors: {
    'editor.background': '#1E293B',
    'editor.foreground': '#E2E8F0',
    'editor.lineHighlightBackground': '#0D948810',
    'editor.selectionBackground': '#0D948840',
    'editorCursor.foreground': '#0D9488',
    'editorLineNumber.foreground': '#475569',
    'editorLineNumber.activeForeground': '#0D9488',
    'editorGutter.background': '#0F172A',
    'editorWidget.background': '#1E293B',
    'editor.foldBackground': '#0D948815',
  },
};

function defineTheme(monaco) {
  monaco.editor.defineTheme('codeflow-dark', THEME);
}

export default function CodeEditorPanel({ code, language, activeLine, isPlaying, onChange, onRun, isRunning }) {
  const editorRef = React.useRef(null);
  const monacoRef = React.useRef(null);
  const decorationsRef = React.useRef([]);

  const handleEditorMount = (editor, monaco) => {
    editorRef.current = editor;
    monacoRef.current = monaco;
    defineTheme(monaco);
    monaco.editor.setTheme('codeflow-dark');
  };

  React.useEffect(() => {
    if (editorRef.current && monacoRef.current && activeLine !== null && activeLine > 0) {
      const monacoInstance = monacoRef.current;
      decorationsRef.current = editorRef.current.deltaDecorations(
        decorationsRef.current,
        [
          {
            range: new monacoInstance.Range(activeLine, 1, activeLine, 1),
            options: {
              isWholeLine: true,
              className: 'active-execution-line',
            }
          }
        ]
      );
      editorRef.current.revealLineInCenterIfOutsideViewport(activeLine);
      editorRef.current.setPosition({ lineNumber: activeLine, column: 1 });
    } else if (editorRef.current) {
      decorationsRef.current = editorRef.current.deltaDecorations(decorationsRef.current, []);
    }
  }, [activeLine]);

  return (
    <div className="h-full flex flex-col">
      <div className={`flex-1 relative ${isPlaying ? 'editor-playing' : ''}`}>
        <Editor
          language={LANGUAGE_MAP[language]}
          value={code}
          onChange={onChange}
          onMount={handleEditorMount}
          theme="codeflow-dark"
          options={{
            fontSize: 14,
            fontFamily: 'JetBrains Mono, monospace',
            lineHeight: 1.6,
            minimap: { enabled: false },
            scrollBeyondLastLine: false,
            lineNumbers: 'on',
            readOnly: isPlaying,
            padding: { top: 12 },
            renderLineHighlight: 'all',
            overviewRulerLanes: 0,
            hideCursorInOverviewRuler: true,
            overviewRulerBorder: false,
            scrollbar: {
              verticalScrollbarSize: 6,
              horizontalScrollbarSize: 6,
            },
            cursorStyle: isPlaying ? 'block' : 'line',
          }}
        />
      </div>
      <div className="h-10 flex items-center gap-2 px-3 bg-surface border-t border-surface-lighter shrink-0">
        <button
          onClick={onRun}
          disabled={isRunning || isPlaying}
          aria-label="Run code"
          className={`px-4 py-1.5 rounded text-xs font-semibold transition-all duration-150
            ${isRunning
              ? 'bg-accent/50 text-white/50 cursor-not-allowed'
              : 'bg-accent hover:bg-accent-light text-white'
            }`}
        >
          {isRunning ? (
            <span className="flex items-center gap-1.5">
              <svg className="animate-spin w-3 h-3" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              Running...
            </span>
          ) : (
            '▶ Run'
          )}
        </button>
        <span className="text-[10px] text-slate-500">{language.toUpperCase()}</span>
      </div>
    </div>
  );
}

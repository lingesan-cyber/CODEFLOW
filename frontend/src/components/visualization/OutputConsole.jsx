import React, { useMemo } from 'react';
import { motion } from 'framer-motion';

export default function OutputConsole({ trace, currentStepIndex }) {
  const outputLines = useMemo(() => {
    if (!trace) return [];
    const lines = [];
    for (let i = 0; i <= currentStepIndex; i++) {
      const step = trace[i];
      if (step.output && step.output.trim()) {
        lines.push({ text: step.output.trim(), line: step.line, stepIndex: i });
      }
    }
    return lines;
  }, [trace, currentStepIndex]);

  if (!trace) {
    return (
      <div className="h-20 bg-[#0D1117] border-t border-surface-lighter p-3 shrink-0">
        <span className="text-xs text-slate-600">Output will appear here as you step through...</span>
      </div>
    );
  }

  return (
    <div className="max-h-20 overflow-auto bg-[#0D1117] border-t border-surface-lighter p-3 shrink-0 font-mono text-xs">
      {outputLines.length === 0 ? (
        <span className="text-slate-600">No output yet at this step.</span>
      ) : (
        outputLines.map((line, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, x: -5 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.2 }}
            className="flex items-start gap-2 py-0.5"
          >
            <span className="text-accent shrink-0">&gt;</span>
            <span className="text-slate-300 break-all">{line.text}</span>
            <span className="text-slate-600 shrink-0 ml-auto text-[10px]">[line {line.line}]</span>
          </motion.div>
        ))
      )}
    </div>
  );
}

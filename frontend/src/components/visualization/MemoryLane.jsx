import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const TYPE_COLORS = {
  string: 'bg-type-string/20 border-type-string/40 text-type-string',
  number: 'bg-type-number/20 border-type-number/40 text-type-number',
  boolean: 'bg-type-boolean/20 border-type-boolean/40 text-type-boolean',
  null: 'bg-type-null/20 border-type-null/40 text-type-null',
  list: 'bg-type-list/20 border-type-list/40 text-type-list',
  object: 'bg-type-object/20 border-type-object/40 text-type-object',
  undefined: 'bg-type-null/20 border-type-null/40 text-type-null',
  function: 'bg-accent/20 border-accent/40 text-accent-light',
};

function formatValue(value, type) {
  if (value === null || value === undefined) return 'null';
  if (type === 'string') return `"${value}"`;
  if (type === 'list' || type === 'array') {
    if (Array.isArray(value)) return `[${value.map(v => typeof v === 'string' ? `"${v}"` : v).join(', ')}]`;
    return JSON.stringify(value);
  }
  if (type === 'object') {
    try { return JSON.stringify(value); }
    catch { return String(value); }
  }
  return String(value);
}

export default function MemoryLane({ variables, previousVariables }) {
  if (!variables || variables.length === 0) {
    return (
      <div className="flex items-center justify-center h-full text-slate-600 text-xs">
        Variables will appear here as code executes
      </div>
    );
  }

  const prevMap = {};
  if (previousVariables) {
    previousVariables.forEach((v) => { prevMap[v.name] = v; });
  }

  return (
    <div className="space-y-2" role="list" aria-label="Variables">
      <AnimatePresence mode="popLayout">
        {variables.map((v) => {
          const prev = prevMap[v.name];
          const isNew = v.isNew || !prev;
          const isChanged = v.isChanged || (prev && prev.value !== v.value);
          const isRemoved = false;

          return (
            <motion.div
              key={v.name}
              layout
              initial={isNew ? { x: -20, opacity: 0 } : false}
              animate={isRemoved ? { opacity: 0, scale: 0.8 } : { x: 0, opacity: 1 }}
              exit={{ opacity: 0, scale: 0.8, transition: { duration: 0.3 } }}
              transition={{ type: 'spring', stiffness: 300, damping: 25 }}
              role="listitem"
              aria-label={`Variable ${v.name} = ${formatValue(v.value, v.type)}`}
              aria-live={isChanged ? 'assertive' : 'off'}
              className={`rounded-lg border p-2.5 ${TYPE_COLORS[v.type] || TYPE_COLORS.null}
                ${isChanged ? 'ring-2 ring-amber-400/50' : ''}
                transition-all duration-200`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="font-mono text-xs font-semibold">{v.name}</span>
                <div className="flex gap-1">
                  <span className="text-[9px] px-1 py-0.5 rounded bg-black/20 uppercase tracking-wider">
                    {v.type}
                  </span>
                  <span className={`text-[9px] px-1 py-0.5 rounded bg-black/20 uppercase tracking-wider
                    ${v.scope === 'local' ? 'text-blue-300' : 'text-green-300'}`}>
                    {v.scope}
                  </span>
                </div>
              </div>
              <div className="font-mono text-sm font-bold truncate">
                {formatValue(v.value, v.type)}
              </div>
              {isChanged && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  className="text-[10px] text-amber-300/80 mt-1"
                >
                  was {formatValue(prev?.value, prev?.type)}
                </motion.div>
              )}
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}

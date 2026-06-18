import React, { useState } from 'react';

export default function PredictionGame({ code, language, onReveal, onSkip }) {
  const [prediction, setPrediction] = useState('');

  const handleReveal = () => {
    onReveal(prediction);
  };

  return (
    <div className="h-full flex flex-col items-center justify-center p-6">
      <div className="max-w-lg w-full space-y-4">
        <div className="text-center">
          <div className="text-2xl mb-2">🔮</div>
          <h2 className="text-lg font-semibold text-white">Before we run this code...</h2>
          <p className="text-sm text-slate-400 mt-1">
            What do you think will be printed?
          </p>
        </div>

        <textarea
          value={prediction}
          onChange={(e) => setPrediction(e.target.value)}
          placeholder='Type your prediction here, e.g. "Hello, Alice"'
          aria-label="Your prediction of what the code will output"
          className="w-full h-24 bg-surface-light border border-surface-lighter rounded-lg p-3 text-sm font-mono text-white placeholder-slate-600 resize-none focus:outline-none focus:ring-2 focus:ring-accent/50"
        />

        <div className="flex gap-3">
          <button
            onClick={handleReveal}
            disabled={!prediction.trim()}
            aria-label="Reveal and run code"
            className="flex-1 px-4 py-2.5 bg-accent hover:bg-accent-light text-white rounded-lg text-sm font-semibold transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            🔍 Reveal & Run
          </button>
          <button
            onClick={onSkip}
            aria-label="Skip prediction and run"
            className="px-4 py-2.5 text-slate-400 hover:text-white text-sm transition-colors"
          >
            Skip & Run
          </button>
        </div>
      </div>
    </div>
  );
}

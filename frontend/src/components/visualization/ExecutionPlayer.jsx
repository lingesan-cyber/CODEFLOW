import React, { useEffect, useCallback, useRef } from 'react';

const SPEEDS = {
  slow: 1200,
  normal: 600,
  fast: 200,
};

export default function ExecutionPlayer({ trace, currentStepIndex, isPlaying, onStepChange, onPlayPause }) {
  const [speed, setSpeed] = React.useState('normal');
  const timerRef = useRef(null);

  const totalSteps = trace?.length ?? 0;

  useEffect(() => {
    if (isPlaying && trace) {
      timerRef.current = setInterval(() => {
        if (currentStepIndex < totalSteps - 1) {
          onStepChange(currentStepIndex + 1);
        } else {
          onPlayPause();
        }
      }, SPEEDS[speed]);
    }
    return () => clearInterval(timerRef.current);
  }, [isPlaying, currentStepIndex, totalSteps, speed, onStepChange, onPlayPause]);

  const handleStepForward = useCallback(() => {
    if (currentStepIndex < totalSteps - 1) {
      onStepChange(currentStepIndex + 1);
    }
  }, [currentStepIndex, totalSteps, onStepChange]);

  const handleStepBack = useCallback(() => {
    if (currentStepIndex > 0) {
      onStepChange(currentStepIndex - 1);
    }
  }, [currentStepIndex, onStepChange]);

  const handleKeyDown = useCallback((e) => {
    if (e.key === ' ' || e.key === 'Space') {
      e.preventDefault();
      if (trace) onPlayPause();
    }
    if (e.key === 'ArrowRight') handleStepForward();
    if (e.key === 'ArrowLeft') handleStepBack();
  }, [trace, onPlayPause, handleStepForward, handleStepBack]);

  if (!trace) {
    return (
      <div className="h-10 flex items-center px-4 bg-surface-light border-b border-surface-lighter shrink-0">
        <span className="text-xs text-slate-500">Run your code to start the execution trace.</span>
      </div>
    );
  }

  return (
    <div
      className="h-10 flex items-center gap-2 px-3 bg-surface-light border-b border-surface-lighter shrink-0"
      role="toolbar"
      aria-label="Execution player controls"
      onKeyDown={handleKeyDown}
      tabIndex={0}
    >
      <button
        onClick={handleStepBack}
        disabled={currentStepIndex === 0}
        aria-label="Step backward"
        className="p-1 rounded text-slate-400 hover:text-white hover:bg-surface-lighter disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
      </button>

      <button
        onClick={onPlayPause}
        aria-label={isPlaying ? 'Pause execution' : 'Play execution'}
        className="p-1.5 rounded text-white bg-accent hover:bg-accent-light transition-colors"
      >
        {isPlaying ? (
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M6 4h4v16H6V4zm8 0h4v16h-4V4z" /></svg>
        ) : (
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg>
        )}
      </button>

      <button
        onClick={handleStepForward}
        disabled={currentStepIndex === totalSteps - 1}
        aria-label="Step forward"
        className="p-1 rounded text-slate-400 hover:text-white hover:bg-surface-lighter disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
      </button>

      <span className="text-xs text-slate-400 ml-1 min-w-[80px]">
        Step {currentStepIndex + 1} of {totalSteps}
      </span>

      <div className="ml-auto flex items-center gap-1">
        {Object.entries(SPEEDS).map(([name]) => (
          <button
            key={name}
            onClick={() => setSpeed(name)}
            aria-label={`Set speed to ${name}`}
            className={`px-2 py-0.5 rounded text-[10px] font-medium transition-colors
              ${speed === name ? 'bg-accent/20 text-accent-light' : 'text-slate-500 hover:text-white'}
            `}
          >
            {name.charAt(0).toUpperCase() + name.slice(1)}
          </button>
        ))}
      </div>
    </div>
  );
}

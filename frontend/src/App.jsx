import React, { useState, useCallback } from 'react';
import Navbar from './components/layout/Navbar';
import LanguageSelector from './components/layout/LanguageSelector';
import CodeEditorPanel from './components/editor/CodeEditorPanel';
import ExecutionPlayer from './components/visualization/ExecutionPlayer';
import MemoryLane from './components/visualization/MemoryLane';
import CallStackTower from './components/visualization/CallStackTower';
import OutputConsole from './components/visualization/OutputConsole';
import StepExplainer from './components/explainer/StepExplainer';
import ErrorStory from './components/explainer/ErrorStory';
import PredictionGame from './components/prediction/PredictionGame';
import ErrorBoundary from './components/layout/ErrorBoundary';
import { DEFAULT_SNIPPETS } from './utils/snippets';

export default function App() {
  const [language, setLanguage] = useState('python');
  const [code, setCode] = useState(DEFAULT_SNIPPETS.python);
  const [trace, setTrace] = useState(null);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [error, setError] = useState(null);
  const [explanations, setExplanations] = useState(null);
  const [errorExplanation, setErrorExplanation] = useState(null);
  const [predictionMode, setPredictionMode] = useState(false);

  const currentStep = trace?.[currentStepIndex] ?? null;
  const previousStep = trace?.[currentStepIndex - 1] ?? null;

  const handleLanguageChange = useCallback((lang) => {
    setLanguage(lang);
    setCode(DEFAULT_SNIPPETS[lang]);
    setTrace(null);
    setCurrentStepIndex(0);
    setIsPlaying(false);
    setError(null);
    setExplanations(null);
    setErrorExplanation(null);
  }, []);

  const handleRun = useCallback(async (userPrediction) => {
    setIsRunning(true);
    setError(null);
    setTrace(null);
    setExplanations(null);
    setErrorExplanation(null);
    setCurrentStepIndex(0);
    setIsPlaying(false);

    try {
      const res = await fetch('/api/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, language, prediction: userPrediction || null }),
      });
      const data = await res.json();

      if (!data.success) {
        setError(data.error || 'Execution failed');
        if (data.errorExplanation) {
          setErrorExplanation(data.errorExplanation);
        }
        return;
      }

      setTrace(data.trace);
      if (data.explanations) {
        setExplanations(data.explanations);
      }
    } catch (err) {
      setError('Failed to connect to execution server.');
    } finally {
      setIsRunning(false);
    }
  }, [code, language]);

  const handleStepChange = useCallback((index) => {
    setCurrentStepIndex(index);
  }, []);

  return (
    <div className="h-screen flex flex-col bg-surface overflow-hidden">
      <Navbar />
      <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
        {/* Left Panel - Editor */}
        <div className="w-full md:w-[35%] flex flex-col border-r border-surface-lighter">
          <LanguageSelector
            language={language}
            onLanguageChange={handleLanguageChange}
          />
          <div className="flex-1 overflow-hidden">
            <ErrorBoundary fallbackMessage="Editor encountered an issue. Please refresh.">
              <CodeEditorPanel
                code={code}
                language={language}
                activeLine={currentStep?.line ?? null}
                isPlaying={isPlaying}
                onChange={setCode}
                onRun={() => {
                  const hasPrediction = predictionMode && trace === null;
                  if (hasPrediction) return;
                  handleRun();
                }}
                isRunning={isRunning}
              />
            </ErrorBoundary>
          </div>
        </div>

        {/* Right Panel - Visualization + Explanation */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Prediction overlay before first run */}
          {predictionMode && !trace && !isRunning && (
            <div className="flex-1 overflow-auto p-4">
              <PredictionGame
                code={code}
                language={language}
                onReveal={handleRun}
                onSkip={() => { setPredictionMode(false); handleRun(); }}
              />
            </div>
          )}

          {(!predictionMode || trace || isRunning) && (
            <>
              {/* Top: Visual execution area */}
              <div className="flex-1 flex flex-col overflow-hidden border-b border-surface-lighter">
                <ErrorBoundary fallbackMessage="Visualization encountered an issue — editor still works.">
                  <ExecutionPlayer
                    trace={trace}
                    currentStepIndex={currentStepIndex}
                    isPlaying={isPlaying}
                    onStepChange={handleStepChange}
                    onPlayPause={() => setIsPlaying(!isPlaying)}
                  />
                  <div className="flex-1 flex overflow-hidden">
                    <div className="flex-1 overflow-auto p-4">
                      <MemoryLane
                        variables={currentStep?.variables ?? []}
                        previousVariables={previousStep?.variables ?? []}
                      />
                    </div>
                    <div className="w-48 overflow-auto p-4 border-l border-surface-lighter">
                      <CallStackTower
                        callStack={currentStep?.callStack ?? []}
                      />
                    </div>
                  </div>
                  <OutputConsole
                    trace={trace}
                    currentStepIndex={currentStepIndex}
                  />
                </ErrorBoundary>
              </div>

              {/* Bottom: Explanation panel */}
              <div className="h-[50%] overflow-auto p-4">
                <ErrorBoundary fallbackMessage="Explanation unavailable — but you can still step through the code.">
                  {errorExplanation ? (
                    <ErrorStory
                      error={errorExplanation}
                      errorLine={currentStep?.line ?? null}
                      errorType={currentStep?.event ?? 'exception'}
                      language={language}
                      onDismiss={() => setErrorExplanation(null)}
                    />
                  ) : (
                    <StepExplainer
                      explanation={explanations?.[currentStepIndex] ?? null}
                      event={currentStep?.event ?? null}
                      lineNumber={currentStep?.line ?? null}
                      isLoading={isRunning && !explanations}
                    />
                  )}
                  {error && !errorExplanation && (
                    <div className="bg-red-900/30 border border-red-700 rounded-lg p-4 text-red-300">
                      {error}
                    </div>
                  )}
                </ErrorBoundary>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

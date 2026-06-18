import { useState, useEffect, useRef, useCallback } from 'react';

export default function useConfusionDetector(currentStepIndex, isPlaying) {
  const [isConfused, setIsConfused] = useState(false);
  const [confusionLevel, setConfusionLevel] = useState(1);
  const [confusedStepIndex, setConfusedStepIndex] = useState(null);

  const replayCountRef = useRef({});
  const stepEntryTimeRef = useRef({});
  const rangeReplayCountRef = useRef(0);
  const lastDirectionRef = useRef(null);

  useEffect(() => {
    if (isPlaying) {
      setIsConfused(false);
      return;
    }

    const now = Date.now();
    if (!stepEntryTimeRef.current[currentStepIndex]) {
      stepEntryTimeRef.current[currentStepIndex] = now;
    }

    const timeOnStep = now - stepEntryTimeRef.current[currentStepIndex];

    // Signal: Stayed on step > 15 seconds
    if (timeOnStep > 15000 && !isPlaying) {
      setIsConfused(true);
      setConfusedStepIndex(currentStepIndex);
      setConfusionLevel((prev) => Math.min(prev + 1, 3));
    }

    // Signal: Replayed same step 3+ times will be detected via history
  }, [currentStepIndex, isPlaying]);

  const recordStepNavigation = useCallback((prevIndex, nextIndex) => {
    const direction = nextIndex > prevIndex ? 'forward' : 'backward';

    if (direction !== lastDirectionRef.current) {
      rangeReplayCountRef.current += 1;
    }
    lastDirectionRef.current = direction;

    const key = `${Math.min(prevIndex, nextIndex)}-${Math.max(prevIndex, nextIndex)}`;
    replayCountRef.current[key] = (replayCountRef.current[key] || 0) + 1;

    // Signal: Replayed a range more than 2 times
    if (rangeReplayCountRef.current > 2) {
      setIsConfused(true);
      setConfusedStepIndex(nextIndex);
      setConfusionLevel((prev) => Math.min(prev + 1, 3));
    }

    // Signal: Replayed same step 3+ times
    if (replayCountRef.current[key] >= 3) {
      setIsConfused(true);
      setConfusedStepIndex(nextIndex);
      setConfusionLevel((prev) => Math.min(prev + 1, 3));
    }
  }, []);

  const dismissConfusion = useCallback(() => {
    setIsConfused(false);
    setConfusionLevel(1);
    setConfusedStepIndex(null);
    replayCountRef.current = {};
    rangeReplayCountRef.current = 0;
  }, []);

  return { isConfused, confusionLevel, confusedStepIndex, dismissConfusion, recordStepNavigation };
}

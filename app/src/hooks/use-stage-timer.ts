import { useCallback, useEffect, useRef, useState } from "react";

export function useStageTimer<T extends string>(initialStage: T) {
  const [stage, setStageState] = useState<T>(initialStage);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => clearTimer, [clearTimer]);

  const setStage = useCallback((nextStage: T) => {
    clearTimer();
    setStageState(nextStage);
  }, [clearTimer]);

  const scheduleStage = useCallback((
    activeStage: T,
    completedStage: T,
    durationMs: number,
  ) => {
    clearTimer();
    setStageState(activeStage);
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      setStageState(completedStage);
    }, durationMs);
  }, [clearTimer]);

  return { stage, setStage, scheduleStage, clearTimer };
}

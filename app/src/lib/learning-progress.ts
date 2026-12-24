const STORAGE_KEY = "core-learning-progress-v1";

/** Guide title → indexes of the steps that were ticked. Kept in this browser. */
export type LearningProgress = Record<string, number[]>;

export function parseLearningProgress(raw: string | null): LearningProgress {
  if (!raw) return {};
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    return Object.fromEntries(Object.entries(parsed).flatMap(([title, steps]) =>
      Array.isArray(steps) ? [[title, steps.filter((step): step is number => Number.isInteger(step) && step >= 0)]] : []));
  } catch {
    return {};
  }
}

/** Ignores ticks for steps a guide no longer has. */
export function completedSteps(progress: LearningProgress, title: string, stepCount: number): number[] {
  return [...new Set(progress[title] ?? [])].filter((step) => step < stepCount);
}

export function toggleLearningStep(progress: LearningProgress, title: string, step: number): LearningProgress {
  const current = progress[title] ?? [];
  return { ...progress, [title]: current.includes(step) ? current.filter((item) => item !== step) : [...current, step].sort((a, b) => a - b) };
}

export function readLearningProgress(): LearningProgress {
  try { return parseLearningProgress(localStorage.getItem(STORAGE_KEY)); } catch { return {}; }
}

export function saveLearningProgress(progress: LearningProgress) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(progress)); } catch { /* Ticks still work until the page closes. */ }
}

export type PricingInputs = {
  monthlyIncomeTarget: string | number;
  monthlyOverhead: string | number;
  billableHours: string | number;
  projectHours: string | number;
  contingencyPercent: string | number;
  targetMarginPercent: string | number;
};

export type ProjectTimeCost = {
  seconds: number;
  hourlyCostRate?: number;
};

export function safeNonNegative(value: string | number) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.max(0, number) : 0;
}

export function calculatePricing(inputs: PricingInputs) {
  const monthlyCosts =
    safeNonNegative(inputs.monthlyIncomeTarget) + safeNonNegative(inputs.monthlyOverhead);
  const billableHours = safeNonNegative(inputs.billableHours);
  const loadedHourlyCost = billableHours > 0 ? monthlyCosts / billableHours : 0;
  const targetMarginPercent = Math.min(90, safeNonNegative(inputs.targetMarginPercent));
  const projectCostWithBuffer =
    loadedHourlyCost *
    safeNonNegative(inputs.projectHours) *
    (1 + safeNonNegative(inputs.contingencyPercent) / 100);
  const suggestedQuote = projectCostWithBuffer / (1 - targetMarginPercent / 100);
  return {
    monthlyCosts,
    loadedHourlyCost,
    targetMarginPercent,
    projectCostWithBuffer,
    suggestedQuote,
  };
}

export function calculateProjectContribution({
  projectValue,
  directCosts,
  fallbackHourlyCostRate,
  timeEntries,
}: {
  projectValue: number;
  directCosts: number;
  fallbackHourlyCostRate: number;
  timeEntries: ProjectTimeCost[];
}) {
  const trackedSeconds = timeEntries.reduce(
    (total, entry) => total + safeNonNegative(entry.seconds),
    0,
  );
  const labourCost = timeEntries.reduce((total, entry) => {
    const rate = Number.isFinite(entry.hourlyCostRate)
      ? safeNonNegative(entry.hourlyCostRate as number)
      : safeNonNegative(fallbackHourlyCostRate);
    return total + (safeNonNegative(entry.seconds) / 3600) * rate;
  }, 0);
  const totalCost = labourCost + safeNonNegative(directCosts);
  const contribution = safeNonNegative(projectValue) - totalCost;
  return {
    trackedSeconds,
    trackedHours: trackedSeconds / 3600,
    labourCost,
    directCosts: safeNonNegative(directCosts),
    totalCost,
    contribution,
    contributionMargin: projectValue > 0 ? (contribution / projectValue) * 100 : 0,
  };
}

export function formatDuration(seconds: number) {
  const totalSeconds = Math.floor(safeNonNegative(seconds));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const remainingSeconds = totalSeconds % 60;
  if (hours > 0) return `${hours}h ${String(minutes).padStart(2, "0")}m`;
  return `${minutes}m ${String(remainingSeconds).padStart(2, "0")}s`;
}

export type ProjectFinancialRecord = {
  id: number;
  value: number;
  paid: number;
  paymentDue?: string;
};

export type ApprovedScopeChangeFeeTotal = {
  projectId: number;
  feeTotal: number;
};

export type TimeEntryCostSummary = {
  projectId: number;
  costAmount: number;
};

export type FinanceOnlyProjectSummary = {
  id: number;
  baseValue: number;
  approvedScopeChangeFees: number;
  value: number;
  paid: number;
  outstanding: number;
  paymentDue: string;
  labourCost: number;
};

/**
 * Build a Finance-only view using stable references and projection-only
 * summaries. Never attach project names, Delivery descriptions or time logs.
 */
export function buildFinanceOnlyProjectSummaries(
  projectFinancials: readonly ProjectFinancialRecord[],
  approvedScopeChangeFeeTotals: readonly ApprovedScopeChangeFeeTotal[],
  timeCostSummaries: readonly TimeEntryCostSummary[],
): FinanceOnlyProjectSummary[] {
  return projectFinancials.map((record) => {
    const approvedFees = approvedScopeChangeFeeTotals
      .filter((item) => item.projectId === record.id)
      .reduce((total, item) => total + item.feeTotal, 0);
    const value = record.value + approvedFees;
    return {
      id: record.id,
      baseValue: record.value,
      approvedScopeChangeFees: approvedFees,
      value,
      paid: record.paid,
      outstanding: Math.max(0, value - record.paid),
      paymentDue: record.paymentDue || "",
      labourCost: timeCostSummaries
        .filter((item) => item.projectId === record.id)
        .reduce((total, item) => total + item.costAmount, 0),
    };
  });
}

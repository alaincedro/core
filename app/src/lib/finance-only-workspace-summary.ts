export type ProjectFinancialRecord = {
  id: number;
  value: number;
  paid: number;
  paymentDue?: string;
};

export type ScopeChangeFinancialRecord = {
  id: number;
  projectId: number;
  fee: number;
};

export type ScopeChangeApprovalState = {
  id: number;
  approved: boolean;
};

export type TimeEntryCostSummary = {
  id: number;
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
  scopeChangeFinancials: readonly ScopeChangeFinancialRecord[],
  approvalStates: readonly ScopeChangeApprovalState[],
  timeCostSummaries: readonly TimeEntryCostSummary[],
): FinanceOnlyProjectSummary[] {
  const approvedIds = new Set(approvalStates.filter((item) => item.approved).map((item) => item.id));
  return projectFinancials.map((record) => {
    const approvedFees = scopeChangeFinancials
      .filter((item) => item.projectId === record.id && approvedIds.has(item.id))
      .reduce((total, item) => total + item.fee, 0);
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

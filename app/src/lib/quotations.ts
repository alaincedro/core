export type QuotationInputLine = {
  id?: number;
  description: string;
  quantity: string | number;
  unitPrice: string | number;
};

export type QuotationLine = {
  description: string;
  quantity: number;
  unitPrice: number;
  total: number;
};

export type QuotationTotals = {
  lineItems: QuotationLine[];
  valid: boolean;
  subtotal: number;
  discountPercent: number;
  discountAmount: number;
  taxPercent: number;
  taxAmount: number;
  total: number;
};

function finiteNonNegative(value: string | number) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
}

function roundMoney(value: number) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function calculateQuotationTotals(
  input: QuotationInputLine[],
  discountPercentInput: string | number = 0,
  taxPercentInput: string | number = 0,
): QuotationTotals {
  const candidates = input.filter((item) => item.description.trim());
  const valid = candidates.length > 0 && candidates.every((item) => {
    const quantity = Number(item.quantity);
    const unitPrice = Number(item.unitPrice);
    return Number.isFinite(quantity) && quantity > 0 &&
      Number.isFinite(unitPrice) && unitPrice >= 0;
  });
  const lineItems = candidates.map((item) => {
    const quantity = Number(item.quantity);
    const unitPrice = Number(item.unitPrice);
    const safeQuantity = Number.isFinite(quantity) && quantity > 0 ? quantity : 0;
    const safeUnitPrice = Number.isFinite(unitPrice) && unitPrice >= 0 ? unitPrice : 0;
    return {
      description: item.description.trim(),
      quantity: safeQuantity,
      unitPrice: safeUnitPrice,
      total: roundMoney(safeQuantity * safeUnitPrice),
    };
  });
  const subtotal = roundMoney(lineItems.reduce((sum, item) => sum + item.total, 0));
  const discountPercent = Math.min(100, finiteNonNegative(discountPercentInput));
  const taxPercent = Math.min(100, finiteNonNegative(taxPercentInput));
  const discountAmount = roundMoney(subtotal * discountPercent / 100);
  const taxableAmount = Math.max(0, subtotal - discountAmount);
  const taxAmount = roundMoney(taxableAmount * taxPercent / 100);
  const total = roundMoney(taxableAmount + taxAmount);
  return { lineItems, valid, subtotal, discountPercent, discountAmount, taxPercent, taxAmount, total };
}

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

function roundMoney(value: number, fractionDigits: number) {
  const digits = Math.min(4, Math.max(0, Math.trunc(fractionDigits)));
  const scale = 10 ** digits;
  return Math.round((value + Number.EPSILON) * scale) / scale;
}

export function calculateQuotationTotals(
  input: QuotationInputLine[],
  discountPercentInput: string | number = 0,
  taxPercentInput: string | number = 0,
  fractionDigits = 2,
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
      total: roundMoney(safeQuantity * safeUnitPrice, fractionDigits),
    };
  });
  const subtotal = roundMoney(lineItems.reduce((sum, item) => sum + item.total, 0), fractionDigits);
  const discountPercent = Math.min(100, finiteNonNegative(discountPercentInput));
  const taxPercent = Math.min(100, finiteNonNegative(taxPercentInput));
  const discountAmount = roundMoney(subtotal * discountPercent / 100, fractionDigits);
  const taxableAmount = Math.max(0, subtotal - discountAmount);
  const taxAmount = roundMoney(taxableAmount * taxPercent / 100, fractionDigits);
  const total = roundMoney(taxableAmount + taxAmount, fractionDigits);
  return { lineItems, valid, subtotal, discountPercent, discountAmount, taxPercent, taxAmount, total };
}

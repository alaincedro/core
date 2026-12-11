import type { Currency } from "./currencies.ts";

type InvoiceQuotation = {
  client: string;
  clientEmail?: string;
  clientCompany?: string;
  project: string;
  quoteNumber?: string;
  currency: Currency;
  lineItems?: { description: string; quantity: number; unitPrice: number; total: number }[];
  subtotal?: number;
  discountAmount?: number;
  taxAmount?: number;
  amount: number;
  terms?: string;
};

const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (character) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character] || character,
);

const money = (value: number, currency: Currency) => new Intl.NumberFormat(undefined, {
  style: "currency",
  currency,
  maximumFractionDigits: ["RWF", "UGX", "TZS"].includes(currency) ? 0 : 2,
}).format(Number.isFinite(value) ? value : 0);

export function buildQuotationInvoiceHtml(record: InvoiceQuotation, invoiceNumber: string, issuedAt: string) {
  const issuedDate = new Date(issuedAt);
  const dateLabel = Number.isFinite(issuedDate.getTime())
    ? issuedDate.toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" })
    : issuedAt;
  const rows = (record.lineItems || []).map((item) =>
    "<tr><td>" + escapeHtml(item.description) + "</td><td class=\"right\">" + escapeHtml(String(item.quantity)) +
    "</td><td class=\"right\">" + escapeHtml(money(item.unitPrice, record.currency)) +
    "</td><td class=\"right\">" + escapeHtml(money(item.total, record.currency)) + "</td></tr>",
  ).join("");
  const subtotal = Number(record.subtotal ?? record.amount);
  const discount = Number(record.discountAmount || 0);
  const tax = Number(record.taxAmount || 0);
  const terms = record.terms
    ? "<section><h2>Payment terms and notes</h2><p class=\"terms\">" + escapeHtml(record.terms) + "</p></section>"
    : "";
  return "<!doctype html><html lang=\"en\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>" +
    escapeHtml(invoiceNumber) + " — " + escapeHtml(record.project) +
    "</title><style>*{box-sizing:border-box}body{margin:0;padding:40px;background:#f4f6f8;color:#17202b;font:14px/1.6 Arial,sans-serif}.sheet{max-width:820px;margin:0 auto;background:#fff;padding:56px}header{display:flex;justify-content:space-between;gap:24px;border-bottom:2px solid #17202b;padding-bottom:24px}.eyebrow{font-size:11px;letter-spacing:.18em;font-weight:700;color:#4968e8}.draft{font-size:11px;font-weight:700;letter-spacing:.12em;color:#9a6416;border:1px solid #e9d6ad;padding:6px 10px;height:max-content}h1{font-size:34px;margin:16px 0 4px}h2{font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:#667085;margin:30px 0 8px}.muted{color:#667085;font-size:12px}table{width:100%;border-collapse:collapse;margin-top:30px}th,td{text-align:left;padding:12px 8px;border-bottom:1px solid #e6eaf0;font-size:12px}.right{text-align:right}.totals{max-width:330px;margin:22px 0 0 auto}.totals div{display:flex;justify-content:space-between;padding:7px 0}.grand{border-top:2px solid #17202b;margin-top:8px;padding-top:14px!important;font-size:18px;font-weight:700}.terms{white-space:pre-wrap}.footer{margin-top:54px;padding-top:16px;border-top:1px solid #e6eaf0;color:#667085;font-size:10px}@media print{body{padding:0;background:#fff}.sheet{max-width:none;padding:0}@page{margin:18mm}}</style></head><body><main class=\"sheet\"><header><div><div class=\"eyebrow\">CORE / INVOICE</div><h1>" +
    escapeHtml(record.project) + "</h1><p class=\"muted\">Invoice " + escapeHtml(invoiceNumber) + " · Issued " + escapeHtml(dateLabel) +
    "</p></div><span class=\"draft\">DRAFT · NOT PAID</span></header><section><h2>Bill to</h2><strong>" +
    escapeHtml(record.clientCompany || record.client) + "</strong><p class=\"muted\">" + escapeHtml(record.client) +
    (record.clientEmail ? " · " + escapeHtml(record.clientEmail) : "") +
    "</p></section><table><thead><tr><th>Description</th><th class=\"right\">Qty</th><th class=\"right\">Unit price</th><th class=\"right\">Amount</th></tr></thead><tbody>" +
    rows + "</tbody></table><div class=\"totals\"><div><span>Subtotal</span><strong>" + escapeHtml(money(subtotal, record.currency)) +
    "</strong></div><div><span>Discount</span><strong>−" + escapeHtml(money(discount, record.currency)) +
    "</strong></div><div><span>Tax</span><strong>" + escapeHtml(money(tax, record.currency)) +
    "</strong></div><div class=\"grand\"><span>Total due</span><span>" + escapeHtml(money(record.amount, record.currency)) +
    "</span></div></div>" + terms + "<p class=\"footer\">Created from quotation " + escapeHtml(record.quoteNumber || "—") +
    ". This is a draft document; confirm invoice numbering, required tax details and local invoicing requirements before issuing it.</p></main></body></html>";
}

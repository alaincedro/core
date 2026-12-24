export const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (character) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]!);

export type EmailContent = {
  title: string;
  /** Plain text. Everything is escaped here, so callers can pass customer input. */
  paragraphs: string[];
  action: { label: string; url: string };
  footnote: string;
};

/** The one layout for every email CORE sends. Email apps need inline styles, so brand colours are written out. */
export function emailHtml({ title, paragraphs, action, footnote }: EmailContent): string {
  const text = paragraphs.map((paragraph) => `<p style="margin:0 0 16px">${escapeHtml(paragraph)}</p>`).join("");
  const url = escapeHtml(action.url);
  return `<div style="background:#F7F8F6;padding:32px 16px;font-family:Archivo,Arial,sans-serif;font-size:15px;line-height:1.6;color:#18231C">` +
    `<div style="max-width:520px;margin:0 auto;background:#FFFFFF;border:1px solid #E1E7E1;border-radius:12px;padding:32px">` +
    `<p style="margin:0 0 24px;font-size:17px;font-weight:700">CORE</p>` +
    `<h1 style="margin:0 0 12px;font-size:22px;line-height:1.3">${escapeHtml(title)}</h1>${text}` +
    `<p style="margin:24px 0"><a href="${url}" style="display:inline-block;background:#176B4A;color:#FFFFFF;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:600">${escapeHtml(action.label)}</a></p>` +
    `<p style="margin:0;font-size:13px;color:#536057">${escapeHtml(footnote)}</p>` +
    `<p style="margin:16px 0 0;font-size:13px;color:#536057;word-break:break-all">If the button does not work, open this link: ${url}</p>` +
    `</div></div>`;
}

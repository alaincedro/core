export function normalizeCustomHostname(value: string): string | null {
  const candidate = value.trim().toLowerCase();
  if (!candidate || candidate.length > 253 || /\s/.test(candidate) ||
    candidate.includes("/") || candidate.includes("@") || candidate.includes("?") ||
    candidate.includes("#") || candidate.includes(":") || candidate.includes("*") ||
    candidate.includes("\\") || candidate.includes("..")) return null;
  let hostname: string;
  try {
    const parsed = new URL("https://" + candidate);
    if (parsed.username || parsed.password || parsed.port || parsed.pathname !== "/" ||
      parsed.search || parsed.hash) return null;
    hostname = parsed.hostname.toLowerCase();
  } catch {
    return null;
  }
  if (hostname.length > 253 || !hostname.includes(".") ||
    hostname.includes(":") || /^\d{1,3}(?:\.\d{1,3}){3}$/.test(hostname) ||
    hostname === "crt.rw" || hostname.endsWith(".crt.rw") ||
    hostname === "localhost" || hostname.endsWith(".localhost") ||
    hostname.endsWith(".local") || hostname.endsWith(".internal") ||
    hostname.endsWith(".test") || hostname.endsWith(".example") ||
    hostname.endsWith(".invalid") || hostname.endsWith(".onion")) return null;
  const labels = hostname.split(".");
  if (labels.some(label => !label || label.length > 63 ||
    !/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(label))) return null;
  return hostname;
}

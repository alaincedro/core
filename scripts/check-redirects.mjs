import { pathToFileURL } from "node:url";

/** Every public crt.rw address. Add new subdomains here. */
export const ADDRESSES = [
  "http://crt.rw/", "https://crt.rw/", "http://www.crt.rw/", "https://www.crt.rw/",
  "http://core.crt.rw/", "https://core.crt.rw/", "https://core.crt.rw/app", "https://core.crt.rw/account",
  "http://isokox.crt.rw/", "https://isokox.crt.rw/",
];
const MAX_REDIRECTS = 3;

/** Follows redirects one at a time, so a loop is reported with the exact path it takes. */
export async function traceRedirects(start, request = fetch) {
  const path = [start];
  let url = start;
  for (;;) {
    const response = await request(url, { redirect: "manual", signal: AbortSignal.timeout(15_000), headers: { "user-agent": "redirect-check" } });
    await response.body?.cancel();
    const location = response.headers.get("location");
    if (response.status < 300 || response.status > 399 || !location) return { start, path, status: response.status, problem: response.status >= 500 || response.status === 404 ? `answers with error ${response.status}` : null };
    url = new URL(location, url).href;
    const looping = path.includes(url);
    path.push(url);
    if (looping) return { start, path, status: response.status, problem: "redirects in an endless loop" };
    if (path.length > MAX_REDIRECTS + 1) return { start, path, status: response.status, problem: `redirects more than ${MAX_REDIRECTS} times` };
  }
}

/** Tries again before reporting, so one dropped connection does not raise an alarm. */
export async function checkAddress(start, { request = fetch, attempts = 3, pause = 5_000 } = {}) {
  let result;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try { result = await traceRedirects(start, request); }
    catch (error) { result = { start, path: [start], status: 0, problem: `cannot be opened (${error.cause?.code ?? error.name})` }; }
    if (!result.problem) return result;
    if (attempt < attempts) await new Promise((resolve) => setTimeout(resolve, pause));
  }
  return result;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const results = await Promise.all(ADDRESSES.map((address) => checkAddress(address)));
  for (const { start, path, status, problem } of results) {
    if (problem) console.log(`::error::${start} ${problem}: ${path.join(" > ")}`);
    else if (status === 401 || status === 403) console.log(`::warning::${start} opens, but asks visitors to sign in (${status}).`);
    else console.log(`OK ${status} ${path.join(" > ")}`);
  }
  if (results.some((result) => result.problem)) process.exitCode = 1;
}

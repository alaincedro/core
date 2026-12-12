import { createFileRoute } from "@tanstack/react-router";
import { clearBlackSessionCookie, db, json, sameOrigin, sha256 } from "@/lib/accounts.server";

export const Route = createFileRoute("/api/black/logout")({
  server: { handlers: { POST: async ({ request }) => {
    if (!sameOrigin(request)) return json({ error: "Request origin rejected." }, 403);
    const cookie = request.headers.get("cookie") || "";
    const token = cookie.split(";").map(v => v.trim()).find(v => v.startsWith("core_black_session="))?.slice("core_black_session=".length);
    if (token && token.length <= 128) await db().prepare("DELETE FROM sessions WHERE token_hash=?").bind(await sha256(token)).run();
    return json({ ok: true }, 200, { "Set-Cookie": clearBlackSessionCookie() });
  } } }
});

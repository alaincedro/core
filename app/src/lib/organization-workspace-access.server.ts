import { currentUser, json, readJson, sameOrigin } from "@/lib/accounts.server";

export async function requireOrganizationWorkspaceWriter(request: Request) {
  if (!sameOrigin(request)) return json({ error: "Request origin rejected." }, 403);
  const user = await currentUser(request);
  if (!user) return json({ error: "Sign in required." }, 401);
  if (user.plan === "demo") return json({ error: "The demo account does not have a private cloud workspace." }, 403);
  return { user };
}

export async function readOrganizationWorkspaceWriteBody(
  request: Request,
  allowedKeys: string[],
  errorMessage: string,
) {
  const body = await readJson(request, 500_000);
  if (!body || Object.keys(body).some((key) => !allowedKeys.includes(key))) {
    return json({ error: errorMessage }, 400);
  }
  return body;
}

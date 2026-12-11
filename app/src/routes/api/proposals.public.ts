import { createFileRoute } from "@tanstack/react-router";
import { consumeRateLimit, db, json, readJson, sameOrigin, sha256 } from "@/lib/accounts.server";
import { validWorkspaceData } from "@/lib/workspace-validation";

type SharedProposalRow = {
  token_hash: string;
  organization_id: string;
  proposal_id: number;
  snapshot_json: string;
  expires_at: number;
  response_status: "accepted" | "declined" | null;
  revoked_at: string | null;
};

type WorkspaceRow = { data_json: string; version: number };

function quotationExpired(snapshot: Record<string, unknown>) {
  const validUntil = typeof snapshot.validUntil === "string" ? snapshot.validUntil : "";
  return snapshot.documentType === "quotation" && Boolean(validUntil) &&
    validUntil < new Date().toISOString().slice(0, 10);
}

// @ts-expect-error New file route is registered in routeTree.gen.ts during the build.
export const Route = createFileRoute("/api/proposals/public")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          if (!(await consumeRateLimit(request, "proposal-public-view", 80))) {
            return json({ error: "Too many requests. Try again later." }, 429);
          }
          const token = new URL(request.url).searchParams.get("token") || "";
          if (token.length < 32 || token.length > 128) return json({ error: "This proposal link is invalid." }, 404);
          const tokenHash = await sha256(token);
          const database = db();
          const share = await database.prepare(
            "SELECT token_hash,organization_id,proposal_id,snapshot_json,expires_at,response_status,revoked_at FROM shared_proposals WHERE token_hash=?",
          ).bind(tokenHash).first<SharedProposalRow>();
          if (!share || share.revoked_at) return json({ error: "This proposal link is no longer available." }, 404);
          if (share.expires_at <= Math.floor(Date.now() / 1000)) return json({ error: "This proposal link has expired. Contact the sender for a new link." }, 410);
          let proposal: Record<string, unknown>;
          try {
            proposal = JSON.parse(share.snapshot_json) as Record<string, unknown>;
          } catch {
            return json({ error: "This proposal could not be opened." }, 500);
          }
          await database.prepare(
            "UPDATE shared_proposals SET viewed_at=COALESCE(viewed_at,datetime('now')),view_count=view_count+1 WHERE token_hash=? AND revoked_at IS NULL AND expires_at>?",
          ).bind(tokenHash, Math.floor(Date.now() / 1000)).run();
          if (quotationExpired(proposal)) return json({ error: "This quotation has expired. Contact the sender for an updated quotation." }, 410);
          const publicProposal = { ...proposal };
          delete publicProposal.clientEmail;
          return json({ proposal: publicProposal, status: share.response_status || "pending", expiresAt: share.expires_at });
        } catch {
          return json({ error: "The proposal service is temporarily unavailable." }, 503);
        }
      },
      POST: async ({ request }) => {
        if (!sameOrigin(request)) return json({ error: "Request origin rejected." }, 403);
        try {
          if (!(await consumeRateLimit(request, "proposal-public-response", 12))) {
            return json({ error: "Too many response attempts. Try again later." }, 429);
          }
          const body = await readJson(request, 4_000);
          const token = typeof body?.token === "string" ? body.token : "";
          const response = body?.response === "accepted" || body?.response === "declined" ? body.response : "";
          if (token.length < 32 || token.length > 128 || !response) return json({ error: "A valid proposal response is required." }, 400);
          const tokenHash = await sha256(token);
          const database = db();
          const share = await database.prepare(
            "SELECT token_hash,organization_id,proposal_id,snapshot_json,expires_at,response_status,revoked_at FROM shared_proposals WHERE token_hash=?",
          ).bind(tokenHash).first<SharedProposalRow>();
          if (!share || share.revoked_at) return json({ error: "This proposal link is no longer available." }, 404);
          if (share.expires_at <= Math.floor(Date.now() / 1000)) return json({ error: "This proposal link has expired. Contact the sender for a new link." }, 410);
          if (share.response_status) return json({ error: "A response has already been recorded.", status: share.response_status }, 409);
          let snapshot: Record<string, unknown>;
          let data: Record<string, unknown>;
          try {
            snapshot = JSON.parse(share.snapshot_json) as Record<string, unknown>;
          } catch {
            return json({ error: "The proposal could not be read." }, 500);
          }
          if (quotationExpired(snapshot)) return json({ error: "This quotation has expired. Contact the sender for an updated quotation." }, 410);
          const workspace = await database.prepare(
            "SELECT data_json,version FROM organization_workspaces WHERE organization_id=?",
          ).bind(share.organization_id).first<WorkspaceRow>();
          if (!workspace) return json({ error: "The sender's workspace is unavailable." }, 410);
          try {
            data = JSON.parse(workspace.data_json) as Record<string, unknown>;
          } catch {
            return json({ error: "The sender's workspace could not be read." }, 500);
          }
          if (!data || typeof data !== "object" || !validWorkspaceData(data)) {
            return json({ error: "The proposal can no longer be processed safely." }, 409);
          }
          const proposals = Array.isArray(data.savedProposals) ? data.savedProposals as Record<string, unknown>[] : [];
          const proposal = proposals.find((item) => item.id === share.proposal_id);
          if (!proposal || !["Draft", "Sent"].includes(String(proposal.status)) || proposal.projectId) {
            return json({ error: "This proposal has already changed and can no longer accept a response through this link." }, 409);
          }
          if (
            String(proposal.project) !== String(snapshot.project) ||
            String(proposal.deliverables) !== String(snapshot.deliverables) ||
            String(proposal.timeline || "") !== String(snapshot.timeline || "") ||
            String(proposal.terms || "") !== String(snapshot.terms || "") ||
            Number(proposal.amount) !== Number(snapshot.amount) ||
            String(proposal.currency) !== String(snapshot.currency) ||
            String(proposal.client) !== String(snapshot.client) ||
            String(proposal.documentType || "proposal") !== String(snapshot.documentType || "proposal") ||
            String(proposal.quoteNumber || "") !== String(snapshot.quoteNumber || "") ||
            JSON.stringify(proposal.lineItems || []) !== JSON.stringify(snapshot.lineItems || []) ||
            Number(proposal.subtotal || 0) !== Number(snapshot.subtotal || 0) ||
            Number(proposal.discountAmount || 0) !== Number(snapshot.discountAmount || 0) ||
            Number(proposal.taxAmount || 0) !== Number(snapshot.taxAmount || 0) ||
            String(proposal.validUntil || "") !== String(snapshot.validUntil || "")
          ) {
            return json({ error: "The sender has changed this proposal. Ask them for an updated link before responding." }, 409);
          }
          const now = new Date().toISOString();
          let createdProjectId: number | null = null;
          if (response === "accepted") {
            const workspaceCurrency = String(data.currency || "USD");
            if (workspaceCurrency !== String(snapshot.currency)) {
              return json({ error: "The proposal's currency no longer matches the sender's workspace. Contact the sender to issue an updated proposal." }, 409);
            }
            const clients = Array.isArray(data.clients) ? data.clients as Record<string, unknown>[] : [];
            const projects = Array.isArray(data.projects) ? data.projects as Record<string, unknown>[] : [];
            const tasks = Array.isArray(data.tasks) ? data.tasks as Record<string, unknown>[] : [];
            const leads = Array.isArray(data.leads) ? data.leads as Record<string, unknown>[] : [];
            const clientName = String(snapshot.contactName || snapshot.client || "Client");
            const clientCompany = String(snapshot.clientCompany || snapshot.client || "");
            const clientEmail = String(snapshot.clientEmail || "");
            const existingClient = clients.find((client) =>
              (clientEmail && String(client.email || "").toLowerCase() === clientEmail.toLowerCase()) ||
              (String(client.name || "").toLowerCase() === clientName.toLowerCase() && String(client.company || "").toLowerCase() === clientCompany.toLowerCase()),
            );
            if (!existingClient) {
              const clientId = Math.max(Date.now(), ...clients.map((item) => Number(item.id) || 0)) + 1;
              clients.push({ id: clientId, name: clientName, email: clientEmail, company: clientCompany });
            }
            createdProjectId = Math.max(Date.now(), ...projects.map((item) => Number(item.id) || 0)) + 1;
            const taskId = Math.max(Date.now() + 1, ...tasks.map((item) => Number(item.id) || 0)) + 1;
            projects.push({
              id: createdProjectId,
              name: String(snapshot.project || "New project"),
              client: clientCompany || String(snapshot.client || clientName),
              status: "Discovery",
              value: Number(snapshot.amount),
              due: "",
              paymentDue: "",
              paid: 0,
              estimatedHours: 0,
              scopeSummary: String(snapshot.deliverables || ""),
              includedRevisions: 2,
              usedRevisions: 0,
            });
            tasks.push({ id: taskId, title: "Confirm project kickoff and delivery plan", projectId: createdProjectId, due: "", done: false });
            data.clients = clients;
            data.projects = projects;
            data.tasks = tasks;
            if (proposal.leadId !== null && proposal.leadId !== undefined) {
              data.leads = leads.map((lead) => lead.id === proposal.leadId ? { ...lead, status: "Won" } : lead);
            }
            proposal.status = "Accepted";
            proposal.acceptedAt = now;
            proposal.projectId = createdProjectId;
          } else {
            proposal.status = "Declined";
            if (proposal.leadId !== null && proposal.leadId !== undefined && Array.isArray(data.leads)) {
              data.leads = (data.leads as Record<string, unknown>[]).map((lead) => lead.id === proposal.leadId ? { ...lead, status: "Qualified" } : lead);
            }
          }
          if (!validWorkspaceData(data)) return json({ error: "The proposal response could not be saved safely." }, 409);
          const serialized = JSON.stringify(data);
          const currentTime = Math.floor(Date.now() / 1000);
          const results = await database.batch([
            database.prepare(
              "UPDATE organization_workspaces SET data_json=?,updated_at=datetime('now'),version=version+1 WHERE organization_id=? AND version=? AND EXISTS (SELECT 1 FROM shared_proposals WHERE token_hash=? AND response_status IS NULL AND revoked_at IS NULL AND expires_at>?)",
            ).bind(serialized, share.organization_id, workspace.version, tokenHash, currentTime),
            database.prepare(
              "UPDATE shared_proposals SET response_status=?,responded_at=datetime('now') WHERE token_hash=? AND response_status IS NULL AND revoked_at IS NULL AND expires_at>? AND EXISTS (SELECT 1 FROM organization_workspaces WHERE organization_id=? AND version=? AND data_json=?)",
            ).bind(response, tokenHash, currentTime, share.organization_id, workspace.version + 1, serialized),
          ]);
          if ((results[0]?.meta?.changes || 0) !== 1 || (results[1]?.meta?.changes || 0) !== 1) {
            return json({ error: "The proposal changed while your response was being saved. Refresh the link and try again." }, 409);
          }
          return json({ ok: true, status: response, projectCreated: response === "accepted", projectName: response === "accepted" ? String(snapshot.project || "New project") : null }, 200);
        } catch {
          return json({ error: "Your proposal response could not be recorded. Please try again." }, 503);
        }
      },
    },
  },
});

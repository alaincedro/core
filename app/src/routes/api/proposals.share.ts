import { createFileRoute } from "@tanstack/react-router";
import {
  consumeRateLimit,
  currentUser,
  withSameOriginUser,
  requireOrganizationAccess,
  db,
  getOrganizationMembership,
  json,
  randomToken,
  readJson,
  readOrganizationRequest,
  sameOrigin,
  sendAccountEmail,
  sha256,
} from "@/lib/accounts.server";
import { validWorkspaceData } from "@/lib/workspace-validation";
import { hasOrganizationCapability } from "@/lib/organization-capabilities";
import { calculateQuotationTotals } from "@/lib/quotations";
import { normalizeWorkspaceFinancials, validNormalizedWorkspaceFinancials } from "@/lib/workspace-financial-normalization";

type SharedProposalRow = {
  proposal_id: number;
  expires_at: number;
  viewed_at: string | null;
  view_count: number;
  response_status: "accepted" | "declined" | null;
  responded_at: string | null;
  revoked_at: string | null;
  created_at: string;
};

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character] || character,
  );
}

export const Route = createFileRoute("/api/proposals/share")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          const access = await requireOrganizationAccess(request, {
            organizationRequiredMessage: "Choose a workspace.",
            notMemberMessage: "You do not have access to this workspace.",
            isValidOrganizationId: (value) => value.length <= 128,
          });
          if (access instanceof Response) return access;
          const { organizationId, membership } = access;
          if (!hasOrganizationCapability(membership.role, "proposals.read")) return json({ error: "You do not have permission to view proposal sharing records." }, 403);
          const database = db();
          const result = await database.prepare(
            "SELECT proposal_id,expires_at,viewed_at,view_count,response_status,responded_at,revoked_at,created_at FROM shared_proposals WHERE organization_id=? ORDER BY created_at DESC, rowid DESC LIMIT 100",
          ).bind(organizationId).all<SharedProposalRow>();
          return json({
            shares: (result.results || []).map((share) => ({
              proposalId: share.proposal_id,
              expiresAt: share.expires_at,
              viewedAt: share.viewed_at,
              viewCount: share.view_count,
              responseStatus: share.response_status,
              respondedAt: share.responded_at,
              revoked: Boolean(share.revoked_at),
              createdAt: share.created_at,
              expired: share.expires_at <= Math.floor(Date.now() / 1000),
            })),
          });
        } catch {
          return json({ error: "Proposal sharing records could not be loaded." }, 503);
        }
      },
      POST: async ({ request }) => {
        if (!sameOrigin(request)) return json({ error: "Request origin rejected." }, 403);
        try {
          if (!(await consumeRateLimit(request, "proposal-share", 20))) {
            return json({ error: "Too many sharing attempts. Try again later." }, 429);
          }
          const user = await currentUser(request);
          if (!user) return json({ error: "Sign in required." }, 401);
          const body = await readJson(request, 8_000);
          const organizationId = typeof body?.organizationId === "string" ? body.organizationId : "";
          const proposalId = Number(body?.proposalId);
          const sendEmail = body?.sendEmail === true;
          if (!organizationId || organizationId.length > 128 || !Number.isSafeInteger(proposalId) || proposalId <= 0) {
            return json({ error: "Choose a valid proposal and workspace." }, 400);
          }
          const database = db();
          const membership = await database.prepare(
            "SELECT role FROM organization_memberships WHERE organization_id=? AND user_id=?",
          ).bind(organizationId, user.id).first<{ role: string }>();
          if (!membership || !hasOrganizationCapability(membership.role, "workspace.read") || !hasOrganizationCapability(membership.role, "proposals.read") || !hasOrganizationCapability(membership.role, "proposals.write") || !hasOrganizationCapability(membership.role, "proposals.share.create")) return json({ error: "You do not have permission to share this proposal." }, 403);
          const organization = await database.prepare(
            "SELECT name FROM organizations WHERE id=?",
          ).bind(organizationId).first<{ name: string }>();
          const workspace = await database.prepare(
            "SELECT data_json,version FROM organization_workspaces WHERE organization_id=?",
          ).bind(organizationId).first<{ data_json: string; version: number }>();
          if (!workspace) return json({ error: "Workspace records could not be found." }, 404);
          let data: Record<string, unknown>;
          try {
            data = JSON.parse(workspace.data_json) as Record<string, unknown>;
          } catch {
            return json({ error: "Workspace records could not be read." }, 500);
          }
          if (!data || typeof data !== "object" || !validWorkspaceData(data)) {
            return json({ error: "Workspace records failed validation and cannot be shared." }, 409);
          }
          const proposals = Array.isArray(data.savedProposals) ? data.savedProposals as Record<string, unknown>[] : [];
          const proposal = proposals.find((item) => item.id === proposalId);
          if (!proposal) return json({ error: "This proposal no longer exists in the selected workspace." }, 404);
          if (proposal.documentType === "quotation") {
            const items = Array.isArray(proposal.lineItems) ? proposal.lineItems as { description: string; quantity: number; unitPrice: number }[] : [];
            const subtotal = Number(proposal.subtotal || 0);
            const discountAmount = Number(proposal.discountAmount || 0);
            const taxAmount = Number(proposal.taxAmount || 0);
            const taxable = subtotal - discountAmount;
            const discountPercent = subtotal > 0 ? discountAmount / subtotal * 100 : 0;
            const taxPercent = taxable > 0 ? taxAmount / taxable * 100 : 0;
            const totals = calculateQuotationTotals(items, discountPercent, taxPercent, ["RWF", "UGX", "TZS"].includes(String(proposal.currency)) ? 0 : 2);
            if (!totals.valid || Number(proposal.amount) <= 0 || totals.subtotal !== subtotal || totals.discountAmount !== discountAmount ||
              totals.taxAmount !== taxAmount || totals.total !== Number(proposal.amount) ||
              totals.lineItems.some((item, index) => item.total !== Number((items[index] as { total?: number }).total ?? item.total))) {
              return json({ error: "This quotation's saved totals do not match its line items. Reopen and save the quotation before sharing it." }, 409);
            }
          }
          if (["Accepted", "Declined"].includes(String(proposal.status)) || proposal.projectId) {
            return json({ error: "Only a draft or sent proposal can be shared for a client decision." }, 409);
          }
          const workspaceCurrency = String(data.currency || "USD");
          if (String(proposal.currency) !== workspaceCurrency) {
            return json({ error: "Change the workspace currency to match this proposal before sharing it." }, 409);
          }
          const clientEmail = typeof proposal.clientEmail === "string" ? proposal.clientEmail.trim() : "";
          const contactName = typeof proposal.contactName === "string" ? proposal.contactName : String(proposal.client || "there");
          const projectName = String(proposal.project || "Project proposal");
          const expiresAt = Math.floor(Date.now() / 1000) + 14 * 24 * 60 * 60;
          const expiresOn = new Date(expiresAt * 1000).toISOString();
          const snapshot = {
            client: String(proposal.client || ""),
            clientCompany: String(proposal.clientCompany || ""),
            contactName,
            clientEmail,
            project: projectName,
            deliverables: String(proposal.deliverables || ""),
            timeline: String(proposal.timeline || ""),
            amount: Number(proposal.amount),
            currency: String(proposal.currency),
            terms: String(proposal.terms || ""),
            documentType: proposal.documentType === "quotation" ? "quotation" : "proposal",
            quoteNumber: typeof proposal.quoteNumber === "string" ? proposal.quoteNumber : "",
            lineItems: Array.isArray(proposal.lineItems) ? proposal.lineItems : [],
            subtotal: Number(proposal.subtotal || 0),
            discountAmount: Number(proposal.discountAmount || 0),
            taxAmount: Number(proposal.taxAmount || 0),
            validUntil: typeof proposal.validUntil === "string" ? proposal.validUntil : "",
            createdAt: String(proposal.createdAt || ""),
            organizationName: organization?.name || "Core workspace",
            expiresAt: expiresOn,
          };
          const token = randomToken();
          const tokenHash = await sha256(token);
          const results = await database.batch([
            database.prepare(
              "UPDATE shared_proposals SET revoked_at=datetime('now') WHERE organization_id=? AND proposal_id=? AND response_status IS NULL AND revoked_at IS NULL AND EXISTS (SELECT 1 FROM organization_memberships WHERE organization_id=? AND user_id=? AND role=?)",
            ).bind(organizationId, proposalId, organizationId, user.id, membership.role),
            database.prepare(
              "INSERT INTO shared_proposals (token_hash,organization_id,proposal_id,snapshot_json,created_by,expires_at) SELECT ?,?,?,?,?,? WHERE EXISTS (SELECT 1 FROM organization_memberships WHERE organization_id=? AND user_id=? AND role=?)",
            ).bind(tokenHash, organizationId, proposalId, JSON.stringify(snapshot), user.id, expiresAt, organizationId, user.id, membership.role),
          ]);
          if (!results[1]?.meta?.changes) return json({ error: "Your organization access changed. Refresh and try again." }, 403);
          const shareUrl = new URL("/proposal/" + token, request.url).toString();
          let emailSent = false;
          let statusUpdated = false;
          let sentAt: string | null = null;
          let workspaceVersion: number | null = null;
          if (sendEmail && clientEmail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clientEmail)) {
            const html = "<div style=\"font-family:Arial,sans-serif;max-width:620px;margin:0 auto;color:#172033;line-height:1.6\">" +
              "<p>Hello " + escapeHtml(contactName) + ",</p>" +
              "<p>" + escapeHtml(organization?.name || "Your service provider") + " has shared a " + (proposal.documentType === "quotation" ? "quotation" : "project proposal") + " with you.</p>" +
              "<h1 style=\"font-size:22px\">" + escapeHtml(projectName) + "</h1>" +
              "<p><strong>" + (proposal.documentType === "quotation" ? "Quotation total:" : "Investment:") + "</strong> " + escapeHtml(new Intl.NumberFormat("en-US", { style: "currency", currency: String(proposal.currency) }).format(Number(proposal.amount))) + "</p>" +
              "<p><a href=\"" + shareUrl + "\" style=\"display:inline-block;padding:12px 18px;background:#263f9f;color:#fff;text-decoration:none;border-radius:8px\">Review proposal</a></p>" +
              "<p>This private link expires in 14 days. You can review the proposal and record your decision online.</p>" +
              "<p style=\"font-size:12px;color:#687386\">This link records a proposal response; it is not an electronic signature or payment request.</p></div>";
            emailSent = await sendAccountEmail(clientEmail, (proposal.documentType === "quotation" ? "Quotation: " : "Project proposal: ") + projectName, html);
            if (emailSent) {
              const latest = await database.prepare(
                "SELECT data_json,version FROM organization_workspaces WHERE organization_id=?",
              ).bind(organizationId).first<{ data_json: string; version: number }>();
              if (latest) {
                try {
                  const latestData = normalizeWorkspaceFinancials(JSON.parse(latest.data_json) as Record<string, unknown>);
                  const latestProposals = Array.isArray(latestData.savedProposals) ? latestData.savedProposals as Record<string, unknown>[] : [];
                  const latestProposal = latestProposals.find((item) => item.id === proposalId);
                  if (latestProposal && latestProposal.status === "Draft") {
                    sentAt = new Date().toISOString();
                    latestProposal.status = "Sent";
                    latestProposal.sentAt = sentAt;
                    if (!validWorkspaceData(latestData) || !validNormalizedWorkspaceFinancials(latestData)) throw new Error("Normalized proposal workspace is invalid");
                    const saved = await database.prepare(
                      "UPDATE organization_workspaces SET data_json=?,updated_at=datetime('now'),version=version+1 WHERE organization_id=? AND version=? AND EXISTS (SELECT 1 FROM organization_memberships WHERE organization_id=? AND user_id=? AND role=?)",
                    ).bind(JSON.stringify(latestData), organizationId, latest.version, organizationId, user.id, membership?.role ?? "").run();
                    statusUpdated = (saved.meta?.changes || 0) === 1;
                    if (statusUpdated) workspaceVersion = latest.version + 1;
                  } else {
                    statusUpdated = Boolean(latestProposal && latestProposal.status === "Sent");
                    if (statusUpdated) {
                      sentAt = typeof latestProposal?.sentAt === "string" ? latestProposal.sentAt : null;
                      workspaceVersion = latest.version;
                    }
                  }
                } catch {
                  statusUpdated = false;
                }
              }
            }
          }
          return json({
            shareUrl,
            expiresAt,
            emailSent,
            statusUpdated,
            sentAt,
            workspaceVersion,
            emailAvailable: Boolean(clientEmail),
          }, 201);
        } catch {
          return json({ error: "A secure proposal link could not be created." }, 503);
        }
      },
      DELETE: async ({ request }) => {
        try {
          return await withSameOriginUser(request, async (user) => {
            const { body, organizationId } = await readOrganizationRequest(request, 4_000);
            const rawIds = Array.isArray(body?.proposalIds) ? body.proposalIds : [body?.proposalId];
            if (!organizationId || !rawIds.length || rawIds.length > 100 ||
              !rawIds.every((value) => Number.isSafeInteger(value) && Number(value) > 0)) {
              return json({ error: "Choose between 1 and 100 valid proposals and a workspace." }, 400);
            }
            const proposalIds = [...new Set(rawIds as number[])];
            const database = db();
            const membership = await database.prepare(
              "SELECT role FROM organization_memberships WHERE organization_id=? AND user_id=?",
            ).bind(organizationId, user.id).first<{ role: string }>();
            if (!membership || !hasOrganizationCapability(membership.role, "proposals.share.revoke")) return json({ error: "You do not have access to this workspace." }, 403);
            const placeholders = proposalIds.map(() => "?").join(",");
            const result = await database.prepare(
              "UPDATE shared_proposals SET revoked_at=datetime('now') WHERE organization_id=? AND proposal_id IN (" + placeholders + ") AND response_status IS NULL AND revoked_at IS NULL AND EXISTS (SELECT 1 FROM organization_memberships WHERE organization_id=? AND user_id=? AND role=?)",
            ).bind(organizationId, ...proposalIds, organizationId, user.id, membership.role).run();
            if (!result.meta.changes) {
              const currentRole = await getOrganizationMembership(organizationId, user.id);
              if (!currentRole || currentRole.role !== membership.role || !hasOrganizationCapability(currentRole.role, "proposals.share.revoke")) {
                return json({ error: "Your organization access changed. Refresh and try again." }, 403);
              }
            }
            return json({ ok: true, revoked: result.meta.changes || 0 });
          });
        } catch {
          return json({ error: "The proposal link could not be revoked." }, 503);
        }
      },
    },
  },
});

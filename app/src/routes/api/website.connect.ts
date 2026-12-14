import { createFileRoute } from "@tanstack/react-router";
import { withSignedInUser, withSameOriginUser, consumeRateLimit, db, getOrganizationMembership, json, readJson, readOrganizationRequest, sha256 } from "@/lib/accounts.server";
import { validWorkspaceData } from "@/lib/workspace-validation";
import { hasOrganizationCapability } from "@/lib/organization-capabilities";
import { normalizeWorkspaceFinancials, validNormalizedWorkspaceFinancials } from "@/lib/workspace-financial-normalization";

type FormRow = {
  id: string; public_id: string; organization_id: string; name: string;
  website_domain: string; verification_token: string; verified_at: string | null;
  is_active: number; created_at: string;
};
type SubmissionRow = {
  id: string; form_id: string; contact_name: string; email: string; company: string;
  phone: string; message: string; source_url: string; consent_given: number;
  status: string; client_id: number | null; created_at: string; form_name: string;
};
const normalizeDomain = (value: string) => value.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/$/, "");
const validDomain = (value: string) => value.length <= 253 && /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(value);
async function verifyDomain(domain: string, token: string) {
  try {
    const name = "_core-verify." + domain;
    const response = await fetch("https://cloudflare-dns.com/dns-query?name=" + encodeURIComponent(name) + "&type=TXT", {
      headers: { Accept: "application/dns-json" },
    });
    if (!response.ok) return false;
    const data = await response.json() as { Answer?: { data?: string }[] };
    return (data.Answer || []).some((answer) =>
      (answer.data || "").replace(/^"|"$/g, "").replace(/""/g, '"') === "core-verification=" + token,
    );
  } catch { return false; }
}

export const Route = createFileRoute("/api/website/connect")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          return await withSignedInUser(request, async (user) => {
            const organizationId = new URL(request.url).searchParams.get("organizationId") || "";
            const role = await getOrganizationMembership(organizationId, user.id);
            if (!/^org_[a-zA-Z0-9]{8,80}$/.test(organizationId) || !role) {
              return json({ error: "Choose a workspace you belong to." }, 403);
            }
            if (!hasOrganizationCapability(role.role, "website.connections.read")) return json({ error: "You do not have permission to view Website Connect." }, 403);
            const canManage = hasOrganizationCapability(role.role, "website.connections.manage");
            const canReadCrm = hasOrganizationCapability(role.role, "crm.read");
            const [forms, submissions] = await Promise.all([
              db().prepare("SELECT id,public_id,organization_id,name,website_domain,CASE WHEN ?=1 THEN verification_token ELSE '' END AS verification_token,verified_at,is_active,created_at FROM website_forms WHERE organization_id=? ORDER BY created_at DESC")
                .bind(canManage ? 1 : 0, organizationId).all<FormRow>(),
              db().prepare("SELECT s.id,s.form_id,s.contact_name,s.email,s.company,s.phone,s.message,s.source_url,s.consent_given,s.status,CASE WHEN ?=1 THEN s.client_id ELSE NULL END AS client_id,s.created_at,f.name AS form_name FROM website_submissions s JOIN website_forms f ON f.id=s.form_id WHERE s.organization_id=? ORDER BY s.created_at DESC LIMIT 200")
                .bind(canReadCrm ? 1 : 0, organizationId).all<SubmissionRow>(),
            ]);
            return json({ forms: forms.results || [], submissions: submissions.results || [] });
          });
        } catch { return json({ error: "Website connections could not be loaded." }, 503); }
      },
      POST: async ({ request }) => {
        try {
          return await withSameOriginUser(request, async (user) => {
            const { body, organizationId } = await readOrganizationRequest(request, 4_000);
            const name = typeof body?.name === "string" ? body.name.trim() : "";
            const domain = typeof body?.domain === "string" ? normalizeDomain(body.domain) : "";
            if (!/^org_[a-zA-Z0-9]{8,80}$/.test(organizationId) || name.length < 2 || name.length > 80 || !validDomain(domain)) {
              return json({ error: "Enter a connection name and a valid website domain." }, 400);
            }
            const role = await getOrganizationMembership(organizationId, user.id);
            if (!role || !hasOrganizationCapability(role.role, "website.connections.manage")) return json({ error: "Only workspace owners and admins can connect websites." }, 403);
            const existing = await db().prepare("SELECT id FROM website_forms WHERE organization_id=? AND website_domain=?")
              .bind(organizationId, domain).first<{ id: string }>();
            if (existing) return json({ error: "This website is already connected to this workspace." }, 409);
            const id = "wcf_" + crypto.randomUUID().replace(/-/g, "");
            const publicId = "wcp_" + crypto.randomUUID().replace(/-/g, "");
            const token = Array.from(crypto.getRandomValues(new Uint8Array(24)), (byte) => byte.toString(16).padStart(2, "0")).join("");
            const inserted = await db().prepare("INSERT INTO website_forms (id,public_id,organization_id,name,website_domain,verification_token) SELECT ?,?,?,?,?,? WHERE EXISTS (SELECT 1 FROM organization_memberships WHERE organization_id=? AND user_id=? AND role=?)")
              .bind(id, publicId, organizationId, name, domain, token, organizationId, user.id, role.role).run();
            if (!inserted.meta.changes) return json({ error: "Your organization access changed. Refresh and try again." }, 403);
            return json({ form: { id, publicId, name, domain, verificationToken: token, verified: false } }, 201);
          });
        } catch { return json({ error: "The website connection could not be created." }, 503); }
      },
      PATCH: async ({ request }) => {
        try {
          return await withSameOriginUser(request, async (user) => {
            const body = await readJson(request, 4_000);
            const organizationId = typeof body?.organizationId === "string" ? body.organizationId : "";
            const formId = typeof body?.formId === "string" ? body.formId : "";
            const action = body?.action;
            const role = await getOrganizationMembership(organizationId, user.id);
            if (!role || !hasOrganizationCapability(role.role, "website.connections.manage")) return json({ error: "Only workspace owners and admins can manage website connections." }, 403);
            const form = await db().prepare("SELECT id,website_domain,verification_token,verified_at FROM website_forms WHERE id=? AND organization_id=?")
              .bind(formId, organizationId).first<{ id: string; website_domain: string; verification_token: string; verified_at: string | null }>();
            if (!form) return json({ error: "Website connection not found." }, 404);
            if (action === "update") {
              const name = typeof body?.name === "string" ? body.name.trim() : "";
              const domain = typeof body?.domain === "string" ? normalizeDomain(body.domain) : "";
              if (name.length < 2 || name.length > 80 || !validDomain(domain)) {
                return json({ error: "Enter a connection name and a valid website domain." }, 400);
              }
              const duplicate = await db().prepare(
                "SELECT id FROM website_forms WHERE organization_id=? AND website_domain=? AND id!=?",
              ).bind(organizationId, domain, formId).first<{ id: string }>();
              if (duplicate) return json({ error: "Another website in this workspace already uses that domain." }, 409);
              const domainChanged = domain !== form.website_domain;
              const statements = [
                db().prepare(
                  "UPDATE website_forms SET name=?,website_domain=?,verified_at=CASE WHEN website_domain=? THEN verified_at ELSE NULL END,updated_at=datetime('now') WHERE id=? AND organization_id=? AND EXISTS (SELECT 1 FROM organization_memberships WHERE organization_id=? AND user_id=? AND role=?)",
                ).bind(name, domain, domain, formId, organizationId, organizationId, user.id, role.role),
              ];
              if (domainChanged) statements.push(db().prepare(
                "UPDATE website_api_keys SET revoked_at=COALESCE(revoked_at,datetime('now')) WHERE organization_id=? AND form_id=? AND revoked_at IS NULL AND EXISTS (SELECT 1 FROM organization_memberships WHERE organization_id=? AND user_id=? AND role=?)",
              ).bind(organizationId, formId, organizationId, user.id, role.role));
              const results = await db().batch(statements);
              if (!(results[0]?.meta?.changes)) {
                const currentRole = await getOrganizationMembership(organizationId, user.id);
                if (!currentRole || currentRole.role !== role.role || !hasOrganizationCapability(currentRole.role, "website.connections.manage")) {
                  return json({ error: "Your organization access changed. Refresh and try again." }, 403);
                }
                return json({ error: "Website connection changed elsewhere. Refresh and try again." }, 409);
              }
              return json({ updated: true, name, domain, verified: !domainChanged && Boolean(form.verified_at), keysRevoked: domainChanged ? (results[1]?.meta?.changes || 0) : 0 });
            }
            if (action === "verify") {
              if (!(await verifyDomain(form.website_domain, form.verification_token))) {
                return json({ error: "The verification TXT record was not found yet. Check the record and try again." }, 422);
              }
              const verified = await db().prepare("UPDATE website_forms SET verified_at=COALESCE(verified_at,datetime('now')),updated_at=datetime('now') WHERE id=? AND organization_id=? AND EXISTS (SELECT 1 FROM organization_memberships WHERE organization_id=? AND user_id=? AND role=?)")
                .bind(formId, organizationId, organizationId, user.id, role.role).run();
              if (!verified.meta.changes) return json({ error: "Your organization access changed. Refresh and try again." }, 403);
              return json({ verified: true });
            }
            if (action === "createLead") {
              if (!hasOrganizationCapability(role.role, "crm.read") || !hasOrganizationCapability(role.role, "crm.write")) return json({ error: "You need CRM read and write access to create a lead from this enquiry." }, 403);
              const submissionId = typeof body?.submissionId === "string" ? body.submissionId : "";
              const submission = await db().prepare(
                "SELECT id,contact_name,email,company,phone,message FROM website_submissions WHERE id=? AND form_id=? AND organization_id=?",
              ).bind(submissionId, formId, organizationId).first<{
                id: string; contact_name: string; email: string; company: string; phone: string; message: string;
              }>();
              if (!submission) return json({ error: "Website enquiry not found." }, 404);
              const name = submission.contact_name.trim();
              const email = submission.email.trim().slice(0, 254);
              const company = submission.company.trim().slice(0, 200);
              if (!name || name.length > 200) return json({ error: "This enquiry needs a valid contact name before it can become a lead." }, 422);
              const workspace = await db().prepare(
                "SELECT data_json,version FROM organization_workspaces WHERE organization_id=?",
              ).bind(organizationId).first<{ data_json: string; version: number }>();
              if (!workspace) return json({ error: "Create or open the workspace before adding this enquiry to Leads." }, 404);
              let data: Record<string, unknown>;
              try {
                const parsed = JSON.parse(workspace.data_json) as unknown;
                if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("Invalid workspace");
                data = normalizeWorkspaceFinancials(parsed as Record<string, unknown>);
              } catch { return json({ error: "Workspace data could not be read. No changes were made." }, 500); }
              const leads = Array.isArray(data.leads) ? data.leads as Record<string, unknown>[] : [];
              const existingLead = leads.find((lead) => lead && lead.sourceSubmissionId === submissionId);
              if (existingLead && typeof existingLead.id === "number") {
                return json({ created: false, alreadyExists: true, leadId: existingLead.id });
              }
              if (leads.length >= 2_000) return json({ error: "The lead list has reached its current limit. Archive old leads before adding another." }, 409);
              const leadId = Math.max(Date.now(), ...leads.map((lead) => Number.isSafeInteger(lead?.id) ? Number(lead.id) + 1 : 0));
              const lead = {
                id: leadId,
                name,
                email,
                company,
                source: "Website",
                value: 0,
                nextFollowUp: "",
                status: "New",
                sourceSubmissionId: submissionId,
                ...(submission.phone.trim() ? { phone: submission.phone.trim().slice(0, 40) } : {}),
                ...(submission.message.trim() ? { sourceMessage: submission.message.trim().slice(0, 4_000) } : {}),
              };
              const nextData = { ...data, leads: [lead, ...leads] };
              if (!validWorkspaceData(nextData) || !validNormalizedWorkspaceFinancials(nextData)) return json({ error: "The enquiry could not be safely added to this workspace. No changes were made." }, 422);
              const saved = await db().prepare(
                "UPDATE organization_workspaces SET data_json=?,updated_at=datetime('now'),version=version+1 WHERE organization_id=? AND version=? AND EXISTS (SELECT 1 FROM organization_memberships WHERE organization_id=? AND user_id=? AND role=?) RETURNING version",
              ).bind(JSON.stringify(nextData), organizationId, workspace.version, organizationId, user.id, role?.role ?? "")
                .first<{ version: number }>();
              if (!saved) {
                const latest = await db().prepare(
                  "SELECT data_json FROM organization_workspaces WHERE organization_id=?",
                ).bind(organizationId).first<{ data_json: string }>();
                if (latest) {
                  try {
                    const latestData = JSON.parse(latest.data_json) as { leads?: Record<string, unknown>[] };
                    const alreadyAdded = Array.isArray(latestData.leads) ? latestData.leads.find((item) => item?.sourceSubmissionId === submissionId) : undefined;
                    if (alreadyAdded && typeof alreadyAdded.id === "number") return json({ created: false, alreadyExists: true, leadId: alreadyAdded.id });
                  } catch { /* The normal conflict response below is safer than guessing. */ }
                }
                return json({ error: "The workspace changed while this enquiry was being added. Refresh the workspace and try again." }, 409);
              }
              return json({ created: true, leadId, workspaceVersion: saved.version });
            }
            if (action === "linkClient") {
              if (!hasOrganizationCapability(role.role, "crm.read") || !hasOrganizationCapability(role.role, "crm.write")) return json({ error: "You need CRM read and write access to link this enquiry to a client." }, 403);
              const submissionId = typeof body?.submissionId === "string" ? body.submissionId : "";
              const submission = await db().prepare(
                "SELECT id,email,client_id FROM website_submissions WHERE id=? AND organization_id=?",
              ).bind(submissionId, organizationId).first<{ id: string; email: string; client_id: number | null }>();
              if (!submission) return json({ error: "Website enquiry not found." }, 404);
              if (submission.client_id !== null) return json({ linked: true, clientId: submission.client_id });
              if (!submission.email) return json({ error: "This enquiry has no email address to match against existing clients." }, 422);
              const workspace = await db().prepare(
                "SELECT data_json FROM organization_workspaces WHERE organization_id=?",
              ).bind(organizationId).first<{ data_json: string }>();
              if (!workspace) return json({ error: "Workspace data could not be found." }, 404);
              let clients: { id: number; email?: string }[] = [];
              try {
                const data = JSON.parse(workspace.data_json) as { clients?: unknown };
                clients = Array.isArray(data.clients) ? data.clients as { id: number; email?: string }[] : [];
              } catch { return json({ error: "Workspace data could not be read." }, 500); }
              const normalized = submission.email.trim().toLowerCase();
              const client = clients.find((item) => item && Number.isSafeInteger(item.id) && typeof item.email === "string" && item.email.trim().toLowerCase() === normalized);
              if (!client) return json({ error: "No existing client has this email. Add or convert the customer in Clients first." }, 404);
              const linked = await db().prepare(
                "UPDATE website_submissions SET client_id=?,status='linked' WHERE id=? AND organization_id=? AND client_id IS NULL AND EXISTS (SELECT 1 FROM organization_memberships WHERE organization_id=? AND user_id=? AND role=?)",
              ).bind(client.id, submissionId, organizationId, organizationId, user.id, role.role).run();
              if (!linked.meta.changes) {
                const currentRole = await getOrganizationMembership(organizationId, user.id);
                if (!currentRole || currentRole.role !== role.role || !hasOrganizationCapability(currentRole.role, "website.connections.manage")) {
                  return json({ error: "Your organization access changed. Refresh and try again." }, 403);
                }
                return json({ error: "This enquiry was updated elsewhere. Refresh and try again." }, 409);
              }
              return json({ linked: true, clientId: client.id });
            }
            if (action === "toggle") {
              const active = body?.active === true ? 1 : 0;
              const updated = await db().prepare("UPDATE website_forms SET is_active=?,updated_at=datetime('now') WHERE id=? AND organization_id=? AND EXISTS (SELECT 1 FROM organization_memberships WHERE organization_id=? AND user_id=? AND role=?)")
                .bind(active, formId, organizationId, organizationId, user.id, role.role).run();
              if (!updated.meta.changes) return json({ error: "Your organization access changed. Refresh and try again." }, 403);
              return json({ updated: true, active: active === 1 });
            }
            return json({ error: "Choose a supported connection action." }, 400);
          });
        } catch { return json({ error: "The website connection could not be updated." }, 503); }
      },
      DELETE: async ({ request }) => {
        try {
          return await withSameOriginUser(request, async (user) => {
            const { body, organizationId } = await readOrganizationRequest(request, 8_000);
            const rawIds = Array.isArray(body?.formIds) ? body.formIds : [];
            if (!organizationId || !rawIds.length || rawIds.length > 100 ||
              !rawIds.every((id) => typeof id === "string" && /^wcf_[a-f0-9]{32}$/i.test(id))) {
              return json({ error: "Choose between 1 and 100 valid website connections." }, 400);
            }
            const role = await getOrganizationMembership(organizationId, user.id);
            if (!role || !hasOrganizationCapability(role.role, "website.connections.manage")) return json({ error: "Only workspace owners and admins can delete website connections." }, 403);
            const formIds = [...new Set(rawIds as string[])];
            const placeholders = formIds.map(() => "?").join(",");
            const existing = await db().prepare(
              "SELECT id FROM website_forms WHERE organization_id=? AND id IN (" + placeholders + ")",
            ).bind(organizationId, ...formIds).all<{ id: string }>();
            if ((existing.results || []).length !== formIds.length) return json({ error: "One or more websites no longer exist. Refresh and try again." }, 409);
            const statements = [
              db().prepare("DELETE FROM website_api_keys WHERE organization_id=? AND form_id IN (" + placeholders + ") AND EXISTS (SELECT 1 FROM organization_memberships WHERE organization_id=? AND user_id=? AND role=?)").bind(organizationId, ...formIds, organizationId, user.id, role.role),
              db().prepare("DELETE FROM website_submissions WHERE organization_id=? AND form_id IN (" + placeholders + ") AND EXISTS (SELECT 1 FROM organization_memberships WHERE organization_id=? AND user_id=? AND role=?)").bind(organizationId, ...formIds, organizationId, user.id, role.role),
              db().prepare("DELETE FROM website_forms WHERE organization_id=? AND id IN (" + placeholders + ") AND EXISTS (SELECT 1 FROM organization_memberships WHERE organization_id=? AND user_id=? AND role=?)").bind(organizationId, ...formIds, organizationId, user.id, role.role),
            ];
            const results = await db().batch(statements);
            if (!(results[2]?.meta?.changes)) {
              const currentRole = await getOrganizationMembership(organizationId, user.id);
              if (!currentRole || currentRole.role !== role.role || !hasOrganizationCapability(currentRole.role, "website.connections.manage")) {
                return json({ error: "Your organization access changed. Refresh and try again." }, 403);
              }
              return json({ error: "Website connections changed elsewhere. Refresh and try again." }, 409);
            }
            return json({ deleted: results[2]?.meta?.changes || 0 });
          });
        } catch {
          return json({ error: "Website connections could not be deleted." }, 503);
        }
      },
    },
  },
});

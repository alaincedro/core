import { createFileRoute } from "@tanstack/react-router";
import { db, json, requireOrganizationAccess } from "@/lib/accounts.server";
import { hasOrganizationCapability, isOrganizationRole, ORGANIZATION_ROLE_CAPABILITIES } from "@/lib/organization-capabilities";
import { buildOrganizationMapTools, buildOrganizationWorkflows } from "@/lib/organization-map";

type OrganizationRow = {
  id: string;
  name: string;
  organization_type: string;
  industry: string | null;
  created_at: string;
};

type MemberRow = {
  user_id: string;
  email: string;
  role: "owner" | "admin" | "member";
  created_at: string;
};

export const Route = createFileRoute("/api/organization-map")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          const access = await requireOrganizationAccess(request, {
            notMemberMessage: "You do not have access to this organization.",
          });
          if (access instanceof Response) return access;
          const { organizationId, membership, user } = access;
          if (!isOrganizationRole(membership.role) || !hasOrganizationCapability(membership.role, "organization.read")) {
            return json({ error: "You do not have permission to view this organization map." }, 403);
          }

          const database = db();
          const organization = await database.prepare(
            "SELECT id,name,organization_type,industry,created_at FROM organizations WHERE id=?",
          ).bind(organizationId).first<OrganizationRow>();
          if (!organization) return json({ error: "Organization not found." }, 404);

          const [members, otherOrganizations] = await Promise.all([
            hasOrganizationCapability(membership.role, "members.read")
              ? database.prepare(
                  "SELECT m.user_id,u.email,m.role,m.created_at FROM organization_memberships m JOIN users u ON u.id=m.user_id WHERE m.organization_id=? ORDER BY CASE m.role WHEN 'owner' THEN 0 WHEN 'admin' THEN 1 ELSE 2 END,u.email COLLATE NOCASE",
                ).bind(organizationId).all<MemberRow>()
              : Promise.resolve({ results: [] as MemberRow[] }),
            database.prepare(
              "SELECT o.id,o.name,o.organization_type,m.role,o.is_personal FROM organization_memberships m JOIN organizations o ON o.id=m.organization_id WHERE m.user_id=? AND m.organization_id!=? ORDER BY o.is_personal DESC,o.name COLLATE NOCASE",
            ).bind(user.id, organizationId).all<{ id: string; name: string; organization_type: string; role: string; is_personal: number }>(),
          ]);

          const systems: Array<Record<string, unknown>> = [];
          if (hasOrganizationCapability(membership.role, "website.connections.read")) {
            const forms = await database.prepare(
              "SELECT id,name,website_domain,verified_at,is_active,created_at FROM website_forms WHERE organization_id=? ORDER BY created_at DESC LIMIT 100",
            ).bind(organizationId).all<{ id: string; name: string; website_domain: string; verified_at: string | null; is_active: number; created_at: string }>();
            for (const form of forms.results || []) {
              systems.push({
                id: "website:" + form.id,
                type: "website",
                label: form.name,
                detail: form.website_domain,
                status: form.is_active === 1 ? form.verified_at ? "Connected" : "Verification pending" : "Paused",
                route: "Website Connect",
              });
            }
          }
          if (hasOrganizationCapability(membership.role, "domains.manage")) {
            const domains = await database.prepare(
              "SELECT id,hostname,status,ssl_status,dns_status FROM page_domains WHERE organization_id=? AND status!='removed' ORDER BY created_at DESC LIMIT 100",
            ).bind(organizationId).all<{ id: string; hostname: string; status: string; ssl_status: string; dns_status: string }>();
            for (const domain of domains.results || []) {
              systems.push({
                id: "domain:" + domain.id,
                type: "domain",
                label: domain.hostname,
                detail: "Custom domain",
                status: domain.status === "active" ? "Connected" : domain.status === "failed" ? "Needs attention" : "Setup in progress",
                route: "Pages",
              });
            }
          }
          if (hasOrganizationCapability(membership.role, "payments.connections.read")) {
            const payment = await database.prepare(
              "SELECT provider,environment,status,updated_at FROM commerce_payment_connections WHERE organization_id=?",
            ).bind(organizationId).first<{ provider: string; environment: string; status: string; updated_at: string }>();
            if (payment) {
              systems.push({
                id: "payment:" + payment.provider,
                type: "payment",
                label: payment.provider === "flutterwave" ? "Flutterwave" : payment.provider,
                detail: payment.environment + " connection",
                status: payment.status === "active" ? "Active" : payment.status,
                route: "Commerce",
              });
            }
          }

          const role = membership.role;
          return json({
            organization: {
              id: organization.id,
              name: organization.name,
              type: organization.organization_type,
              industry: organization.industry,
              createdAt: organization.created_at,
            },
            viewer: {
              userId: user.id,
              role,
              capabilities: ORGANIZATION_ROLE_CAPABILITIES[role],
            },
            members: (members.results || []).map((member) => ({
              userId: member.user_id,
              email: member.email,
              role: member.role,
              joinedAt: member.created_at,
            })),
            otherOrganizations: (otherOrganizations.results || []).map((item) => ({
              id: item.id,
              name: item.name,
              type: item.organization_type,
              role: item.role,
              isPersonal: item.is_personal === 1,
            })),
            tools: buildOrganizationMapTools(role),
            workflows: buildOrganizationWorkflows(role),
            systems,
          });
        } catch {
          return json({ error: "The Organization Map could not be loaded." }, 503);
        }
      },
    },
  },
});

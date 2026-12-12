import { createFileRoute } from "@tanstack/react-router";
import { currentUser, db, json, readJson, sameOrigin } from "@/lib/accounts.server";

type OrganizationRow = {
  id: string;
  name: string;
  organization_type: string;
  industry: string | null;
  role: "owner" | "admin" | "member";
  is_personal: number;
  created_at: string;
};

const organizationTypes = new Set([
  "business",
  "agency",
  "nonprofit",
  "education",
  "public-sector",
  "team",
  "personal",
]);

// The generated route tree is refreshed by the Vite build; CI typechecks before that step.
// @ts-expect-error The new file route is added to routeTree.gen.ts during the build.
export const Route = createFileRoute("/api/organizations")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          const user = await currentUser(request);
          if (!user) return json({ error: "Sign in required." }, 401);

          const database = db();
          // A personal organization is created lazily for accounts registered after
          // the organization migration was deployed.
          const personalId = `org_${crypto.randomUUID().replace(/-/g, "")}`;
          // D1 batch runs these dependent bootstrap statements in order as one
          // transaction, reducing first-load setup to one database round trip.
          await database.batch([
            database
              .prepare(
                "INSERT OR IGNORE INTO organizations (id,name,organization_type,created_by,is_personal) SELECT ?, 'Personal workspace', 'personal', ?, 1 WHERE NOT EXISTS (SELECT 1 FROM organizations WHERE created_by=? AND is_personal=1)",
              )
              .bind(personalId, user.id, user.id),
            database
              .prepare(
                "INSERT OR IGNORE INTO organization_memberships (id,organization_id,user_id,role) SELECT ?, id, ?, 'owner' FROM organizations WHERE created_by=? AND is_personal=1",
              )
              .bind(`mem_${crypto.randomUUID().replace(/-/g, "")}`, user.id, user.id),
            database
              .prepare(
                "INSERT OR IGNORE INTO organization_workspaces (organization_id,data_json,version,updated_at) SELECT o.id,w.data_json,COALESCE(w.version,1),COALESCE(w.updated_at,datetime('now')) FROM organizations o JOIN workspaces w ON w.user_id=o.created_by WHERE o.created_by=? AND o.is_personal=1",
              )
              .bind(user.id),
          ]);

          const result = await database
            .prepare(
              "SELECT o.id,o.name,o.organization_type,o.industry,m.role,o.is_personal,o.created_at FROM organization_memberships m JOIN organizations o ON o.id=m.organization_id WHERE m.user_id=? ORDER BY o.is_personal DESC,o.name COLLATE NOCASE",
            )
            .bind(user.id)
            .all<OrganizationRow>();

          return json({
            organizations: (result.results || []).map((organization) => ({
              id: organization.id,
              name: organization.name,
              type: organization.organization_type,
              industry: organization.industry,
              role: organization.role,
              isPersonal: organization.is_personal === 1,
              createdAt: organization.created_at,
            })),
          });
        } catch {
          return json({ error: "Organizations could not be loaded." }, 503);
        }
      },

      POST: async ({ request }) => {
        if (!sameOrigin(request)) return json({ error: "Request origin rejected." }, 403);
        try {
          const user = await currentUser(request);
          if (!user) return json({ error: "Sign in required." }, 401);

          const body = await readJson(request, 4_000);
          const name = typeof body?.name === "string" ? body.name.trim() : "";
          const type = typeof body?.type === "string" ? body.type : "business";
          const industry = typeof body?.industry === "string" ? body.industry.trim() : "";

          if (name.length < 2 || name.length > 80) {
            return json({ error: "Organization name must be between 2 and 80 characters." }, 400);
          }
          if (!organizationTypes.has(type) || type === "personal") {
            return json({ error: "Choose a supported organization type." }, 400);
          }
          if (industry.length > 80) {
            return json({ error: "Industry must be 80 characters or fewer." }, 400);
          }

          const organizationId = `org_${crypto.randomUUID().replace(/-/g, "")}`;
          const membershipId = `mem_${crypto.randomUUID().replace(/-/g, "")}`;
          await db().batch([
            db()
              .prepare(
                "INSERT INTO organizations (id,name,organization_type,industry,created_by,is_personal) VALUES (?,?,?,?,?,0)",
              )
              .bind(organizationId, name, type, industry || null, user.id),
            db()
              .prepare(
                "INSERT INTO organization_memberships (id,organization_id,user_id,role) VALUES (?,?,?,'owner')",
              )
              .bind(membershipId, organizationId, user.id),
            db()
              .prepare(
                "INSERT INTO organization_workspaces (organization_id,data_json,version) VALUES (?,?,1)",
              )
              .bind(organizationId, JSON.stringify({ clients: [], projects: [], expenses: [], tasks: [], timeEntries: [], scopeChanges: [], paymentRecords: [], currency: "USD", rateInputs: { monthlyPay: "4200", expenses: "650", hours: "90", projectHours: "24", contingency: "15", targetMargin: "20" }, proposal: { client: "", project: "", deliverables: "", timeline: "", amount: "", terms: "" } })),
          ]);

          return json({
            organization: {
              id: organizationId,
              name,
              type,
              industry: industry || null,
              role: "owner",
              isPersonal: false,
            },
          }, 201);
        } catch {
          return json({ error: "Organization could not be created." }, 503);
        }
      },
    },
  },
});

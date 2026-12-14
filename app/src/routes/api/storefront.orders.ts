import { createFileRoute } from "@tanstack/react-router";
import { hasOrganizationCapability } from "@/lib/organization-capabilities";
import { normalizeWorkspaceFinancials, validNormalizedWorkspaceFinancials } from "@/lib/workspace-financial-normalization";
import { validWorkspaceData } from "@/lib/workspace-validation";
import { consumeRateLimit, withSameOriginUser, db, getOrganizationMembership, isValidEmail, requireOrganizationAccess, json, normalizeEmail, readJson, readOrganizationRequest, sameOrigin } from "@/lib/accounts.server";

type Product = { id: number; name: string; kind: string; price: number; currency: string; status: string };
type OrderRow = {
  id: string; product_id: number; product_name: string; customer_name: string;
  customer_email: string; customer_note: string; amount: number; currency: string;
  payment_status: "unpaid" | "confirmed"; payment_reference: string;
  fulfillment_status: "pending" | "fulfilled" | "cancelled"; created_at: string; client_id: number | null;
};
type WorkspaceClient = { id: number; name: string; email: string; company: string; phone?: string; notes?: string };
const fileRequiredKinds = new Set(["Download", "Template", "Audio & video", "Software"]);

export const Route = createFileRoute("/api/storefront/orders")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          const access = await requireOrganizationAccess(request, {
            organizationRequiredMessage: "Choose a valid workspace.",
            notMemberMessage: "You do not have access to this workspace.",
            isValidOrganizationId: (value) => /^org_[a-zA-Z0-9]{8,80}$/.test(value),
          });
          if (access instanceof Response) return access;
          const { organizationId, membership } = access;
          if (!hasOrganizationCapability(membership.role, "orders.read")) return json({ error: "You do not have permission to view orders." }, 403);
          const canReadCrm = hasOrganizationCapability(membership.role, "crm.read");
          const rows = await db().prepare(
            "SELECT id,product_id,product_name,customer_name,customer_email,customer_note,amount,currency,payment_status,payment_reference,fulfillment_status,created_at,client_id FROM commerce_orders WHERE organization_id=? ORDER BY created_at DESC LIMIT 200",
          ).bind(organizationId).all<OrderRow>();
          return json({ orders: (rows.results || []).map((order) => canReadCrm ? order : { ...order, client_id: null }) });
        } catch {
          return json({ error: "Orders could not be loaded." }, 503);
        }
      },
      POST: async ({ request }) => {
        if (!sameOrigin(request)) return json({ error: "Request origin rejected." }, 403);
        try {
          if (!(await consumeRateLimit(request, "commerce-order-create", 8))) return json({ error: "Too many order requests. Try again later." }, 429);
          const body = await readJson(request, 4_000);
          const requestedOrganizationId = typeof body?.organizationId === "string" ? body.organizationId : "";
          const shop = typeof body?.shop === "string" ? body.shop.trim().toLowerCase() : "";
          const productId = Number(body?.productId);
          const customerName = typeof body?.customerName === "string" ? body.customerName.trim() : "";
          const customerEmail = normalizeEmail(body?.customerEmail);
          const customerNote = typeof body?.customerNote === "string" ? body.customerNote.trim() : "";
          if ((!shop && !/^org_[a-zA-Z0-9]{8,80}$/.test(requestedOrganizationId)) || (shop && !/^[a-z0-9][a-z0-9-]{1,28}[a-z0-9]$/.test(shop)) || !Number.isSafeInteger(productId) || productId <= 0) return json({ error: "Choose a valid product." }, 400);
          const shopRow = shop
            ? await db().prepare("SELECT organization_id FROM pages WHERE slug=? COLLATE NOCASE AND page_type='store' AND status='published'").bind(shop).first<{organization_id:string}>()
              || await db().prepare("SELECT s.organization_id FROM commerce_storefronts s WHERE s.slug=? COLLATE NOCASE AND NOT EXISTS (SELECT 1 FROM pages p WHERE p.organization_id=s.organization_id AND p.page_type='store')").bind(shop).first<{organization_id:string}>()
            : { organization_id: requestedOrganizationId };
          const organizationId = shopRow?.organization_id || "";
          if (!organizationId) return json({ error: "This shop is unavailable." }, 404);
          if (customerName.length < 2 || customerName.length > 120 || !isValidEmail(customerEmail) || customerNote.length > 500) {
            return json({ error: "Enter a name, valid email address and a note under 500 characters." }, 400);
          }
          const workspace = await db().prepare(
            "SELECT data_json FROM organization_workspaces WHERE organization_id=?",
          ).bind(organizationId).first<{ data_json: string }>();
          if (!workspace) return json({ error: "This storefront is unavailable." }, 404);
          const data = JSON.parse(workspace.data_json) as { digitalProducts?: unknown; clients?: unknown };
          const products = Array.isArray(data.digitalProducts) ? data.digitalProducts as Product[] : [];
          const product = products.find((item) => item && item.id === productId && item.status === "Published");
          if (!product || !Number.isFinite(product.price) || product.price < 0 || !/^[A-Z]{3}$/.test(product.currency)) {
            return json({ error: "This product is no longer available." }, 404);
          }
          if (fileRequiredKinds.has(product.kind)) {
            const file = await db().prepare(
              "SELECT 1 AS present FROM commerce_product_files WHERE organization_id=? AND product_id=?",
            ).bind(organizationId, productId).first<{ present: number }>();
            if (!file) return json({ error: "This product is not ready to order." }, 409);
          }
          const clients = Array.isArray(data.clients) ? data.clients as WorkspaceClient[] : [];
          const matchedClient = clients.find((client) =>
            client && typeof client.email === "string" &&
            normalizeEmail(client.email) === normalizeEmail(customerEmail),
          );
          const id = "ord_" + crypto.randomUUID().replace(/-/g, "");
          await db().prepare(
            "INSERT INTO commerce_orders (id,organization_id,product_id,product_name,customer_name,customer_email,customer_note,amount,currency,client_id) VALUES (?,?,?,?,?,?,?,?,?,?)",
          ).bind(id, organizationId, productId, product.name.slice(0, 200), customerName, customerEmail, customerNote, product.price, product.currency, matchedClient?.id ?? null).run();
          return json({ order: { id, productName: product.name, amount: product.price, currency: product.currency, paymentStatus: "unpaid" } }, 201);
        } catch {
          return json({ error: "Your order request could not be submitted. Please try again." }, 503);
        }
      },
      PATCH: async ({ request }) => {
        try {
          return await withSameOriginUser(request, async (user) => {
            const { body, organizationId } = await readOrganizationRequest(request, 4_000);
            const orderId = typeof body?.orderId === "string" ? body.orderId : "";
            const paymentStatus = body?.paymentStatus === "confirmed" || body?.paymentStatus === "unpaid" ? body.paymentStatus : "";
            const fulfillmentStatus = ["pending", "fulfilled", "cancelled"].includes(String(body?.fulfillmentStatus)) ? String(body?.fulfillmentStatus) : "";
            const paymentReference = typeof body?.paymentReference === "string" ? body.paymentReference.trim() : "";
            const linkCustomer = body?.linkCustomer === true;
            if (!/^org_[a-zA-Z0-9]{8,80}$/.test(organizationId) || !/^ord_[a-f0-9-]{36}$/.test(orderId) || (!paymentStatus && !fulfillmentStatus && !linkCustomer)) return json({ error: "Choose a valid order update." }, 400);
            if (linkCustomer) {
              const membership = await getOrganizationMembership(organizationId, user.id);
              if (!membership || !hasOrganizationCapability(membership.role, "orders.manage") || !hasOrganizationCapability(membership.role, "crm.read") || !hasOrganizationCapability(membership.role, "crm.write")) return json({ error: "You need order-management and CRM read/write access to link an order to a client." }, 403);
              const database = db();
              const order = await database.prepare(
                "SELECT customer_name,customer_email,client_id FROM commerce_orders WHERE id=? AND organization_id=?",
              ).bind(orderId, organizationId).first<{ customer_name: string; customer_email: string; client_id: number | null }>();
              if (!order) return json({ error: "This order could not be found." }, 404);
              if (order.client_id !== null) return json({ updated: true, clientId: order.client_id, clientCreated: false });
              const workspace = await database.prepare(
                "SELECT data_json,version FROM organization_workspaces WHERE organization_id=?",
              ).bind(organizationId).first<{ data_json: string; version: number }>();
              if (!workspace) return json({ error: "Workspace data could not be found." }, 404);
              let data: Record<string, unknown>;
              try { data = normalizeWorkspaceFinancials(JSON.parse(workspace.data_json) as Record<string, unknown>); }
              catch { return json({ error: "Workspace data could not be read." }, 500); }
              const clients = Array.isArray(data.clients) ? data.clients as WorkspaceClient[] : [];
              let client = clients.find((item) =>
                item && typeof item.email === "string" &&
                normalizeEmail(item.email) === normalizeEmail(order.customer_email),
              );
              let clientCreated = false;
              let nextDataJson: string | null = null;
              if (!client) {
                const maxId = clients.reduce((max, item) =>
                  item && Number.isSafeInteger(item.id) ? Math.max(max, item.id) : max, 0);
                client = {
                  id: Math.max(Date.now(), maxId + 1),
                  name: order.customer_name.slice(0, 200),
                  email: normalizeEmail(order.customer_email),
                  company: "",
                  notes: "Added from Commerce order " + orderId + ".",
                };
                data.clients = [...clients, client];
                if (!validWorkspaceData(data) || !validNormalizedWorkspaceFinancials(data)) return json({ error: "The customer could not be safely added to this workspace." }, 409);
                nextDataJson = JSON.stringify(data);
                clientCreated = true;
              }
              if (!client || !Number.isSafeInteger(client.id)) return json({ error: "A valid client record could not be prepared." }, 409);
              if (clientCreated && nextDataJson) {
                const results = await database.batch([
                  database.prepare(
                    "UPDATE organization_workspaces SET data_json=?,updated_at=datetime('now'),version=version+1 WHERE organization_id=? AND version=? AND data_json=? AND EXISTS (SELECT 1 FROM organization_memberships WHERE organization_id=? AND user_id=? AND role=?)",
                  ).bind(nextDataJson, organizationId, workspace.version, workspace.data_json, organizationId, user.id, membership.role),
                  database.prepare(
                    "UPDATE commerce_orders SET client_id=?,updated_at=datetime('now') WHERE id=? AND organization_id=? AND client_id IS NULL AND EXISTS (SELECT 1 FROM organization_workspaces WHERE organization_id=? AND version=? AND data_json=?)",
                  ).bind(client.id, orderId, organizationId, organizationId, workspace.version + 1, nextDataJson),
                ]);
                if (!(results[0]?.meta?.changes) || !(results[1]?.meta?.changes)) {
                  return json({ error: "The workspace changed while linking this customer. Refresh and try again." }, 409);
                }
              } else {
                const linked = await database.prepare(
                  "UPDATE commerce_orders SET client_id=?,updated_at=datetime('now') WHERE id=? AND organization_id=? AND client_id IS NULL AND EXISTS (SELECT 1 FROM organization_memberships WHERE organization_id=? AND user_id=? AND role=?)",
                ).bind(client.id, orderId, organizationId, organizationId, user.id, membership.role).run();
                if (!linked.meta.changes) {
                  const latest = await database.prepare(
                    "SELECT client_id FROM commerce_orders WHERE id=? AND organization_id=?",
                  ).bind(orderId, organizationId).first<{ client_id: number | null }>();
                  if (!latest?.client_id) return json({ error: "This order could not be linked. Refresh and try again." }, 409);
                  return json({ updated: true, clientId: latest.client_id, clientCreated: false });
                }
              }
              return json({ updated: true, clientId: client.id, clientCreated, ...(clientCreated ? { client, workspaceVersion: workspace.version + 1 } : {}) });
            }
            if (paymentReference.length > 160 || (paymentStatus === "confirmed" && paymentReference.length < 2)) return json({ error: "Add a short payment reference before confirming payment." }, 400);
            const membership = await getOrganizationMembership(organizationId, user.id);
            if (!membership || !hasOrganizationCapability(membership.role, "orders.manage")) return json({ error: "Only workspace owners and admins can update orders." }, 403);
            const currentOrder = await db().prepare(
              "SELECT payment_status,fulfillment_status FROM commerce_orders WHERE id=? AND organization_id=?",
            ).bind(orderId, organizationId).first<{ payment_status: string; fulfillment_status: string }>();
            if (!currentOrder) return json({ error: "This order could not be found." }, 404);
            const nextPaymentStatus = paymentStatus || currentOrder.payment_status;
            const nextFulfillmentStatus = fulfillmentStatus || currentOrder.fulfillment_status;
            if (nextFulfillmentStatus === "fulfilled" && nextPaymentStatus !== "confirmed") {
              return json({ error: "Confirm payment before marking this order fulfilled." }, 409);
            }
            if (nextFulfillmentStatus === "fulfilled" && nextPaymentStatus !== currentOrder.payment_status && paymentStatus === "unpaid") {
              return json({ error: "A fulfilled order cannot be marked unpaid." }, 409);
            }
            const result = await db().prepare(
              "UPDATE commerce_orders SET payment_status=COALESCE(?,payment_status),payment_reference=CASE WHEN ? IS NULL THEN payment_reference ELSE ? END,fulfillment_status=COALESCE(?,fulfillment_status),updated_at=datetime('now') WHERE id=? AND organization_id=? AND EXISTS (SELECT 1 FROM organization_memberships WHERE organization_id=? AND user_id=? AND role=?)",
            ).bind(paymentStatus || null, paymentStatus === "confirmed" ? paymentReference : null, paymentReference, fulfillmentStatus || null, orderId, organizationId, organizationId, user.id, membership.role).run();
            if (!result.meta.changes) {
              const currentRole = await getOrganizationMembership(organizationId, user.id);
              if (!currentRole || currentRole.role !== membership.role || !hasOrganizationCapability(currentRole.role, "orders.manage")) {
                return json({ error: "Your organization access changed. Refresh and try again." }, 403);
              }
              return json({ error: "This order could not be found." }, 404);
            }
            return json({ updated: true });
          });
        } catch {
          return json({ error: "The order could not be updated." }, 503);
        }
      },
    },
  },
});

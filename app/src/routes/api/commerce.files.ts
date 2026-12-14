import { createFileRoute } from "@tanstack/react-router";
import { withSignedInUser, withSameOriginUser, db, getOrganizationMembership, json, readOrganizationRequest, } from "@/lib/accounts.server";
import { bindings } from "@/lib/bindings.server";
import { hasOrganizationCapability } from "@/lib/organization-capabilities";

const MAX_FILE_BYTES = 25 * 1024 * 1024;
const allowedTypes = new Set([
  "application/pdf",
  "application/zip",
  "application/x-zip-compressed",
  "application/octet-stream",
  "image/jpeg",
  "image/png",
  "image/webp",
  "audio/mpeg",
  "audio/mp4",
  "video/mp4",
]);

type ProductFileRow = {
  id: string;
  object_key: string;
  file_name: string;
  content_type: string;
  size_bytes: number;
};

export const Route = createFileRoute("/api/commerce/files")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          return await withSignedInUser(request, async (user) => {
            const url = new URL(request.url);
            const organizationId = url.searchParams.get("organizationId") || "";
            const productId = Number(url.searchParams.get("productId"));
            if (!organizationId || organizationId.length > 128 || !Number.isSafeInteger(productId) || productId <= 0) {
              return json({ error: "Choose a valid product and workspace." }, 400);
            }
            if (!hasOrganizationCapability((await getOrganizationMembership(organizationId, user.id))?.role, "commerce.files.read")) {
              return json({ error: "You do not have access to this workspace." }, 403);
            }
            const row = await db().prepare(
              "SELECT id,object_key,file_name,content_type,size_bytes FROM commerce_product_files WHERE organization_id=? AND product_id=?",
            ).bind(organizationId, productId).first<ProductFileRow>();
            if (!row) return json({ error: "No file is attached to this product." }, 404);
            const bucket = bindings().STORAGE;
            if (!bucket) return json({ error: "Private file storage is not configured." }, 503);
            const object = await bucket.get(row.object_key);
            if (!object) return json({ error: "The stored product file is unavailable." }, 404);
            const safeName = row.file_name.replace(/[\r\n"]/g, "_");
            return new Response(await object.arrayBuffer(), {
              headers: {
                "Content-Type": row.content_type,
                "Content-Length": String(row.size_bytes),
                "Content-Disposition": `attachment; filename="${safeName}"; filename*=UTF-8''${encodeURIComponent(row.file_name)}`,
                "Cache-Control": "private, no-store",
                "X-Content-Type-Options": "nosniff",
              },
          });
          });
        } catch {
          return json({ error: "The product file could not be retrieved." }, 503);
        }
      },
      POST: async ({ request }) => {
        try {
          return await withSameOriginUser(request, async (user) => {
            const organizationId = request.headers.get("x-core-organization") || "";
            const productId = Number(request.headers.get("x-core-product"));
            let fileName = request.headers.get("x-core-file-name") || "";
            try { fileName = decodeURIComponent(fileName).trim(); } catch { return json({ error: "Use a valid file name." }, 400); }
            const contentType = (request.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
            const contentLength = Number(request.headers.get("content-length"));
            if (!organizationId || organizationId.length > 128 || !Number.isSafeInteger(productId) || productId <= 0) {
              return json({ error: "Choose a valid product and workspace." }, 400);
            }
            if (!fileName || fileName.length > 180 || /[\r\n\\/]/.test(fileName)) {
              return json({ error: "Use a valid file name of 180 characters or fewer." }, 400);
            }
            if (!allowedTypes.has(contentType)) return json({ error: "This file type is not supported." }, 415);
            if (!Number.isSafeInteger(contentLength) || contentLength <= 0 || contentLength > MAX_FILE_BYTES) {
              return json({ error: "Files must be between 1 byte and 25 MB." }, 413);
            }
            if (!request.body) return json({ error: "Choose a file to upload." }, 400);
            const membership = await getOrganizationMembership(organizationId, user.id);
            if (!membership || !hasOrganizationCapability(membership.role, "commerce.files.write")) {
              return json({ error: "You do not have access to this workspace." }, 403);
            }
            const workspace = await db().prepare(
              "SELECT data_json FROM organization_workspaces WHERE organization_id=?",
            ).bind(organizationId).first<{ data_json: string }>();
            if (!workspace) return json({ error: "Workspace data was not found." }, 404);
            let data: Record<string, unknown>;
            try {
              data = JSON.parse(workspace.data_json) as Record<string, unknown>;
            } catch {
              return json({ error: "Workspace data could not be read." }, 500);
            }
            const products = Array.isArray(data.digitalProducts) ? data.digitalProducts : [];
            const productExists = products.some((item) =>
              item && typeof item === "object" && Number((item as { id?: unknown }).id) === productId,
            );
            if (!productExists) return json({ error: "This product does not exist in the selected workspace." }, 404);
            const bucket = bindings().STORAGE;
            if (!bucket) return json({ error: "Private file storage is not configured." }, 503);

            const previous = await db().prepare(
              "SELECT object_key FROM commerce_product_files WHERE organization_id=? AND product_id=?",
            ).bind(organizationId, productId).first<{ object_key: string }>();
            const objectKey = `commerce/${organizationId}/${productId}/${crypto.randomUUID()}`;
            const reader = request.body.getReader();
            const chunks: Uint8Array[] = [];
            let streamedBytes = 0;
            while (true) {
              const part = await reader.read();
              if (part.done) break;
              streamedBytes += part.value.byteLength;
              if (streamedBytes > MAX_FILE_BYTES) {
                await reader.cancel();
                return json({ error: "Product files cannot exceed 25 MB." }, 413);
              }
              chunks.push(part.value);
            }
            if (streamedBytes !== contentLength) return json({ error: "The uploaded file size did not match the request." }, 400);
            const fileBytes = new Uint8Array(streamedBytes);
            let offset = 0;
            for (const chunk of chunks) { fileBytes.set(chunk, offset); offset += chunk.byteLength; }
            await bucket.put(objectKey, fileBytes, {
              httpMetadata: { contentType },
              customMetadata: { organizationId, productId: String(productId), uploadedBy: user.id },
          });
          try {
            const fileId = `cpf_${crypto.randomUUID().replace(/-/g, "")}`;
            const saved = await db().prepare(
              "INSERT INTO commerce_product_files (id,organization_id,product_id,object_key,file_name,content_type,size_bytes,created_by) SELECT ?,?,?,?,?,?,?,? WHERE EXISTS (SELECT 1 FROM organization_memberships WHERE organization_id=? AND user_id=? AND role=?) ON CONFLICT(organization_id,product_id) DO UPDATE SET id=excluded.id,object_key=excluded.object_key,file_name=excluded.file_name,content_type=excluded.content_type,size_bytes=excluded.size_bytes,created_by=excluded.created_by,created_at=datetime('now')",
            ).bind(fileId, organizationId, productId, objectKey, fileName, contentType, contentLength, user.id, organizationId, user.id, membership.role).run();
            if (!saved.meta.changes) {
              await bucket.delete(objectKey);
              return json({ error: "Your organization access changed. Refresh and try again." }, 403);
            }
          } catch (error) {
            await bucket.delete(objectKey);
            throw error;
          }
          if (previous?.object_key) await bucket.delete(previous.object_key);
          return json({ file: { name: fileName, contentType, sizeBytes: contentLength } });
          });
        } catch {
          return json({ error: "The product file could not be uploaded." }, 503);
        }
      },
      DELETE: async ({ request }) => {
        try {
          return await withSameOriginUser(request, async (user) => {
            const { body, organizationId } = await readOrganizationRequest(request, 8_000);
            const productIds = Array.isArray(body?.productIds) ? body.productIds : [];
            if (!organizationId || organizationId.length > 128 || !productIds.length || productIds.length > 100 ||
              !productIds.every((id) => Number.isSafeInteger(id) && Number(id) > 0)) {
              return json({ error: "Choose between 1 and 100 valid products." }, 400);
            }
            const membership = await getOrganizationMembership(organizationId, user.id);
            if (!membership || !hasOrganizationCapability(membership.role, "commerce.files.delete")) {
              return json({ error: "You do not have access to this workspace." }, 403);
            }
            const workspace = await db().prepare(
              "SELECT data_json FROM organization_workspaces WHERE organization_id=?",
            ).bind(organizationId).first<{ data_json: string }>();
            if (!workspace) return json({ error: "Workspace data was not found." }, 404);
            let products: unknown[] = [];
            try {
              const data = JSON.parse(workspace.data_json) as { digitalProducts?: unknown };
              products = Array.isArray(data.digitalProducts) ? data.digitalProducts : [];
            } catch { return json({ error: "Workspace data could not be read." }, 500); }
            const selected = [...new Set(productIds as number[])];
            if (selected.some((id) => !products.some((item) => item && typeof item === "object" && Number((item as { id?: unknown }).id) === id))) {
              return json({ error: "One or more products no longer exist. Refresh and try again." }, 409);
            }
            const placeholders = selected.map(() => "?").join(",");
            const files = await db().prepare(
              "SELECT product_id,object_key FROM commerce_product_files WHERE organization_id=? AND product_id IN (" + placeholders + ")",
            ).bind(organizationId, ...selected).all<{ product_id: number; object_key: string }>();
            const currentMembership = await getOrganizationMembership(organizationId, user.id);
            if (!currentMembership || currentMembership.role !== membership.role || !hasOrganizationCapability(currentMembership.role, "commerce.files.delete")) {
              return json({ error: "Your organization access changed. Refresh and try again." }, 403);
            }
            const bucket = bindings().STORAGE;
            if ((files.results || []).length && !bucket) return json({ error: "Private file storage is not configured. Product files were not removed." }, 503);
            if (bucket) {
              for (const file of files.results || []) await bucket.delete(file.object_key);
            }
            const deleted = await db().prepare(
              "DELETE FROM commerce_product_files WHERE organization_id=? AND product_id IN (" + placeholders + ") AND EXISTS (SELECT 1 FROM organization_memberships WHERE organization_id=? AND user_id=? AND role=?)",
            ).bind(organizationId, ...selected, organizationId, user.id, currentMembership.role).run();
            if (!deleted.meta.changes && (files.results || []).length) {
              const currentRole = await getOrganizationMembership(organizationId, user.id);
              if (!currentRole || currentRole.role !== currentMembership.role || !hasOrganizationCapability(currentRole.role, "commerce.files.delete")) {
                // The object deletion already succeeded under the prior authorization; finish removing its now-invalid metadata.
                await db().prepare(
                  "DELETE FROM commerce_product_files WHERE organization_id=? AND product_id IN (" + placeholders + ")",
                ).bind(organizationId, ...selected).run();
              } else {
                return json({ error: "Product files changed elsewhere. Refresh and try again." }, 409);
              }
            }
            return json({ deletedFiles: (files.results || []).length });
          });
        } catch {
          return json({ error: "Product files could not be removed." }, 503);
        }
      },
    },
  },
});

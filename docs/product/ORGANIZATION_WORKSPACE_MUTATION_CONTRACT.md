# CORE — Organization Workspace Mutation Contract

**Status:** Organization snapshot cutover complete; granular access rollout pending, 14 December 2026  
**Scope:** Safely replace whole-document organization workspace writes with module-owned mutations while preserving existing customer data and client behavior.

## 1. Why this migration is required

The current organization workspace is one versioned JSON document in `organization_workspaces.data_json`. The browser loads the document, keeps its collections in separate React state, and sends the complete document to `PUT /api/workspace` after any change.

The current optimistic version check prevents two devices from silently overwriting a newer snapshot. It does not limit which part of the snapshot a member can change. The server cannot tell whether a client intended to update Leads, Tasks, Finance or every module.

The typed capability catalog and centralized `workspace.read` / `workspace.write` checks are useful compatibility foundations, but they do not yet provide module or record isolation. The existing member role retains `workspace.write` to preserve current behavior.

**Non-negotiable rule:** Do not expose granular My Access permissions or imply that one module is protected from another until every write path is enforced through the new mutation contract and the legacy whole-snapshot write path is safely retired or restricted.

## 2. Target architecture

Keep D1 and the existing canonical workspace as the source of truth during the first migration. Do not create a second database or copy records into a graph store.

Add a dedicated mutation endpoint:

`POST /api/workspace/mutations`

Request:

```json
{
  "organizationId": "org_...",
  "expectedVersion": 12,
  "changes": {
    "leads": [],
    "tasks": []
  }
}
```

The endpoint accepts only an explicit, non-empty set of supported collection or preference keys. Each key represents one independently authorized mutation domain. The server merges those keys into the current canonical document; omitted keys remain unchanged.

Response:

```json
{
  "ok": true,
  "version": 13,
  "updatedAt": "..."
}
```

A stale `expectedVersion` returns HTTP 409 with the current version. Invalid keys, invalid data, missing membership or insufficient capability fail closed. The endpoint never accepts a caller-supplied role, actor ID, scope or capability decision.

## 3. Mutation domains and compatibility mapping

Begin with a code-owned registry, not tenant-editable permissions. Every key maps to:
- one stable mutation-domain ID;
- one canonical capability;
- a validator for the changed value;
- any required cross-collection validation;
- the source route or UI flows that are allowed to mutate it.

Initial proposed mapping:

| Domain | Workspace keys | Capability family |
|---|---|---|
| CRM | `clients`, `leads` | `crm.write` |
| Proposals | `savedProposals` | `proposals.write` |
| Delivery | `projects`, `tasks`, `scopeChanges` | `delivery.write` |
| Finance | `expenses`, `timeEntries`, `paymentRecords` | `finance.write` |
| Commerce catalogue | `digitalProducts` | `commerce.catalog.write` |
| Workspace preferences | `notificationReadIds`, `mutedNotificationCategories`, `currency`, `rateInputs`, `proposal` | `workspace.preferences.write` |

These are proposed capability names for the migration contract, not a claim that the catalog already contains them. During compatibility rollout, each new capability must preserve the currently shipped `workspace.write` allow/deny result. Do not narrow member access or grant new access as a side effect of renaming a capability.

The registry must reject duplicate key ownership and unknown keys. A single request may update multiple domains only when the caller is authorized for every included domain. A failed domain check rejects the whole request; partial success is not allowed.

## 4. Server-side execution sequence

For every request:

1. Enforce same-origin and bounded JSON parsing.
2. Resolve the verified session on the server.
3. Validate the organization ID and load the caller's current membership and role.
4. Validate that `expectedVersion` is a safe integer and `changes` contains only known keys.
5. Resolve every key to its capability and require all capabilities for the current role.
6. Load the current organization snapshot and version. Treat malformed stored JSON as a server error; never overwrite it.
7. Merge only the requested keys into the current snapshot.
8. Run full merged-workspace validation plus domain-specific and relationship validation. This catches dangling references and preserves cross-module invariants.
9. Apply the update with a compare-and-swap condition on organization ID and expected version. The SQL mutation must also confirm that the same user still has the membership role used for authorization, preventing a role-change time-of-check/time-of-use race.
10. Return the new version. If the compare-and-swap affects no row, return 409 and do not retry by replacing newer data.

For a workspace row that does not yet exist, use an insert guarded by a current-membership predicate and the same capability policy. Do not create a second row or silently reset an existing workspace.

## 5. Client synchronization protocol

The browser must track the last server-confirmed snapshot separately from the current React state.

- On successful cloud load, initialize the baseline from the exact server response before enabling autosave.
- On initial local-to-cloud migration, use the existing guarded import path, then set the baseline to the uploaded snapshot.
- Before autosave, compare each supported collection/preference key with the baseline using deterministic JSON comparison. Send only changed keys to the mutation endpoint.
- Do not send unchanged collections. A local edit to Tasks must never send the Leads or Finance arrays.
- After success, advance only the baseline keys included in that request and update the shared version. If a user edits a key while a request is in flight, the next autosave compares the newer state against the confirmed baseline and sends the remaining difference.
- Preserve the current single-flight queue and 409 conflict experience. Never auto-retry a stale write by re-reading the version and overwriting the server.
- Keep local recovery storage and export/import behavior. A deliberate full-workspace restore is a separate, explicit, high-impact operation—not a normal autosave.

All direct server-side workspace mutations must participate in the same version discipline. For example, proposal sharing, website enquiry conversion and commerce order-to-client linking must either use the shared mutation service or atomically update the snapshot and version under the same concurrency rules. A route must not write stale serialized JSON over a newer workspace.

## 6. Legacy PUT migration and compatibility

The current `PUT /api/workspace` cannot remain a general member write path after granular module permissions are enabled.

Use a staged rollout:

**Stage A — Additive:** introduce the mutation endpoint and domain registry; keep legacy PUT behavior unchanged. No new granular UI promises.

**Stage B — Client migration:** move autosave to baseline-based changed-key requests. Migrate every direct write path and verify that version changes are consistent. Keep a temporary, explicit compatibility marker in telemetry/audit so legacy writes can be counted without recording customer content.

**Stage C — Compatibility retirement:** after the new client is deployed and all known writers are migrated, restrict or remove organization-wide snapshot replacement. Provide a clear refresh/recovery response for stale browser tabs. Do not silently discard their local changes. Personal-workspace migration/import behavior must be assessed separately.

**Stage D — Granular authorization:** only after legacy write retirement and route coverage tests pass, assign differentiated role/team/record scopes and expose My Access as an accurate server-derived projection.

A customer-facing role change must include an impact preview and explain which existing workflows will become unavailable. Do not change existing members' effective access without an explicit product migration decision and safe recovery path.

## 7. Cross-route write inventory required before implementation

The implementation owner must locate and classify every path that writes `organization_workspaces.data_json`, including:
- `PUT /api/workspace`;
- proposal share status transitions;
- website submission-to-lead/client conversion;
- commerce order-to-client linking;
- any administrative or import/reset workflow.

For each path, record its actor, organization boundary, capability, validation, version behavior, audit requirement and client retry behavior. A new API does not create isolation if a second route can still replace the whole snapshot.

## 8. Required automated tests

- Authorized owner, admin and member compatibility for every mutation domain.
- Unknown role, unknown key, missing key, empty changes and mixed allowed/denied domain requests fail closed.
- Cross-organization IDs and membership substitution are rejected.
- A role change between policy lookup and write prevents the mutation.
- A stale version returns 409 and leaves all collections unchanged.
- Updating one key leaves every omitted key byte-for-byte equivalent after JSON parsing.
- A malformed current snapshot is never overwritten.
- Full merged validation rejects broken references across clients, leads, proposals, projects, tasks, time entries, scope changes and payment records.
- Concurrent updates to different keys cannot silently erase each other; the losing client receives a conflict and can reconcile.
- Initial workspace creation, empty collections, import, export, local recovery and organization switching remain safe.
- All direct server-side writers increment the same version and cannot write stale snapshots.
- The legacy PUT route cannot bypass differentiated capabilities once Stage D is enabled.
- Existing personal workspaces and test/demo workspaces remain isolated.

## 9. First implementation slice

Start with the shared mutation registry, pure merge/validation helpers and a new endpoint, plus unit tests. Do not immediately refactor every UI interaction.

Then migrate the browser autosave protocol with a baseline ref and changed-key payloads. In the same migration, update or route through the shared mutation service for all direct server-side snapshot writers.

The first release keeps the compatibility role matrix unchanged. Once the new write path has complete automated route coverage and production behavior is verified, proceed to the next phase: explicit module permissions and the Organization Map's server-derived My Access view.

## 10. Explicit non-goals

- No graph database.
- No automatic team or department inference.
- No cross-organization data sharing.
- No per-field permission editor.
- No AI-generated authorization decisions.
- No silent role changes or access reductions.
- No deletion, schema reset or destructive customer-data migration.
- No production data seeding outside the designated Founder-created test accounts.


## 11. Actual cutover status — 14 December 2026

The organization snapshot compatibility retirement has been implemented:

- `PUT /api/workspace?organizationId=…` checks that the caller is an organization member with the existing workspace-write capability, then returns HTTP 410 and `WORKSPACE_RESTORE_REQUIRED`. It does not replace the organization snapshot.
- Browser autosave uses changed-key `POST /api/workspace/mutations` with the last server-confirmed version.
- Initial device migration and deliberate conflict resolution use `POST /api/workspace/restore`, with distinct insert-only and versioned-replacement reasons.
- Personal workspace writes remain on the personal workspace path and are not treated as organization writes.
- Known direct server-side workspace writers retain their own actor, organization, version and current-role predicates. Public token and provider callback paths remain separately authorized service/customer workflows.

Stage C is therefore complete for the organization-wide snapshot PUT. Stage D is not complete: the current role-to-capability mapping still preserves the owner/admin/member compatibility policy, and members retain the current broad workspace capabilities. Do not present the current map as custom or record-level authorization.

import { useMemo, useState } from "react";

export type ManagedRecord = Record<string, unknown> & { id: string | number };
export type ManagedCollection = { key: string; label: string; description: string; items: ManagedRecord[] };

function labelFor(key: string) {
  return key.replace(/([A-Z])/g, " $1").replace(/^./, (value) => value.toUpperCase());
}
function displayName(record: ManagedRecord) {
  for (const key of ["name", "title", "label", "project", "client", "email", "description"]) {
    const value = record[key];
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return String(record.id);
}

export function WorkspaceDataManager({ collections, organizationId, setCollection }: {
  collections: ManagedCollection[];
  organizationId: string;
  setCollection: (collection: string, updater: (items: ManagedRecord[]) => ManagedRecord[]) => void;
}) {
  const [collectionKey, setCollectionKey] = useState(collections[0]?.key || "");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Array<string | number>>([]);
  const [editing, setEditing] = useState<ManagedRecord | null>(null);
  const [draft, setDraft] = useState<Record<string, unknown>>({});
  const [complexFields, setComplexFields] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const collection = collections.find((item) => item.key === collectionKey) || collections[0];
  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!collection) return [];
    return collection.items.filter((record) => !term || Object.entries(record).some(([key, value]) => {
      if (key === "id" || value === null || value === undefined) return false;
      return (typeof value === "string" || typeof value === "number" || typeof value === "boolean")
        ? String(value).toLowerCase().includes(term)
        : JSON.stringify(value).toLowerCase().includes(term);
    }));
  }, [collection, query]);
  const selectedInView = filtered.filter((item) => selected.includes(item.id)).length;
  const allInViewSelected = filtered.length > 0 && selectedInView === filtered.length;

  function openEditor(record: ManagedRecord) {
    setEditing(record);
    setDraft({ ...record });
    const complex: Record<string, string> = {};
    for (const [key, value] of Object.entries(record)) {
      if (key !== "id" && value !== null && typeof value === "object") complex[key] = JSON.stringify(value, null, 2);
    }
    setComplexFields(complex);
    setError("");
    setNotice("");
  }

  function recordsFor(key: string) { return collections.find((item) => item.key === key)?.items || []; }

  async function updateRecord(record: ManagedRecord) {
    if (!collection) return;
    const id = Number(record.id);
    if (!Number.isSafeInteger(id) || id <= 0) throw new Error("This record has an invalid identifier.");
    if (collection.key === "savedProposals") {
      const existing = recordsFor("savedProposals").find((item) => item.id === id);
      if (existing && existing.status !== "Draft") throw new Error("Sent, accepted and declined proposals are preserved as commercial decision records. Reopen or duplicate a draft to make changes.");
    }
    if (collection.key === "scopeChanges" && recordsFor("scopeChanges").some((item) => item.id === id && item.status === "Approved")) {
      throw new Error("Approved scope changes are preserved as approval records and cannot be edited.");
    }
    setCollection(collection.key, (items) => items.map((item) => item.id === id ? record : item));
  }

  async function deleteRecords(ids: Array<string | number>) {
    if (!collection || !organizationId) throw new Error("Choose a saved workspace first.");
    const numericIds = ids.map(Number);
    if (!numericIds.length || numericIds.some((id) => !Number.isSafeInteger(id) || id <= 0)) throw new Error("One or more record identifiers are invalid.");
    if (collection.key === "savedProposals" && recordsFor("savedProposals").some((item) => numericIds.includes(Number(item.id)) && item.status !== "Draft")) {
      throw new Error("Sent, accepted and declined proposals are preserved as commercial decision records and cannot be deleted here.");
    }
    if (collection.key === "projects") {
      const protectedHistory = ["paymentRecords", "timeEntries", "scopeChanges"].some((key) =>
        recordsFor(key).some((item) => numericIds.includes(Number(item.projectId)))) ||
        recordsFor("savedProposals").some((item) => numericIds.includes(Number(item.projectId)) && item.status === "Accepted");
      if (protectedHistory) throw new Error("This project has payment, time, scope or accepted-proposal history. Remove eligible records individually first; CORE will not erase that history as a side effect of deleting a project.");
    }
    if (collection.key === "scopeChanges" && recordsFor("scopeChanges").some((item) => numericIds.includes(Number(item.id)) && item.status === "Approved")) {
      throw new Error("Approved scope changes are preserved as commercial approval records and cannot be deleted here.");
    }
    if (collection.key === "savedProposals") {
      const response = await fetch("/api/proposals/share", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ organizationId, proposalIds: numericIds }) });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Proposal share links could not be revoked. No proposal records were deleted.");
    }
    if (collection.key === "digitalProducts") {
      const response = await fetch("/api/commerce/files", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ organizationId, productIds: numericIds }) });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Product files could not be removed. No product records were deleted.");
    }
    const removed = new Set(numericIds);
    switch (collection.key) {
      case "clients":
        setCollection("clients", (items) => items.filter((item) => !removed.has(Number(item.id))));
        setCollection("leads", (items) => items.map((item) => item.clientId && removed.has(Number(item.clientId)) ? { ...item, clientId: undefined } : item));
        setCollection("projects", (items) => items.map((item) => item.clientId && removed.has(Number(item.clientId)) ? { ...item, clientId: undefined } : item));
        setCollection("savedProposals", (items) => items.map((item) => item.clientId && removed.has(Number(item.clientId)) ? { ...item, clientId: undefined } : item));
        break;
      case "leads":
        setCollection("leads", (items) => items.filter((item) => !removed.has(Number(item.id))));
        setCollection("savedProposals", (items) => items.map((item) => item.leadId !== null && removed.has(Number(item.leadId)) ? { ...item, leadId: null } : item));
        break;
      case "savedProposals": setCollection("savedProposals", (items) => items.filter((item) => !removed.has(Number(item.id)))); break;
      case "projects":
        setCollection("projects", (items) => items.filter((item) => !removed.has(Number(item.id))));
        setCollection("tasks", (items) => items.map((item) => item.projectId !== null && removed.has(Number(item.projectId)) ? { ...item, projectId: null } : item));
        setCollection("expenses", (items) => items.map((item) => item.projectId && removed.has(Number(item.projectId)) ? { ...item, projectId: null } : item));
        setCollection("savedProposals", (items) => items.map((item) => item.projectId && removed.has(Number(item.projectId)) ? { ...item, projectId: undefined } : item));
        break;
      case "tasks":
        setCollection("tasks", (items) => items.filter((item) => !removed.has(Number(item.id))).map((item) => item.dependsOnTaskId && removed.has(Number(item.dependsOnTaskId)) ? { ...item, dependsOnTaskId: null } : item));
        break;
      case "expenses":
      case "timeEntries":
      case "scopeChanges":
      case "paymentRecords":
      case "digitalProducts":
        setCollection(collection.key, (items) => items.filter((item) => !removed.has(Number(item.id))));
        break;
      default: throw new Error("This record collection cannot be deleted here.");
    }
  }

  async function saveEdit() {
    if (!collection || !editing || busy) return;
    const next: Record<string, unknown> = { ...draft, id: editing.id };
    try {
      for (const [key, raw] of Object.entries(complexFields)) {
        if (!raw.trim()) { next[key] = Array.isArray(editing[key]) ? [] : {}; continue; }
        next[key] = JSON.parse(raw);
      }
    } catch {
      setError("One of the structured fields contains invalid JSON. Correct it before saving.");
      return;
    }
    setBusy(true); setError("");
    try {
      await updateRecord(next as ManagedRecord);
      setEditing(null);
      setNotice("Record updated. Changes will sync to the workspace.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Record could not be updated.");
    } finally { setBusy(false); }
  }

  async function deleteSelected() {
    if (!collection || !selected.length || busy) return;
    const ids = selected.filter((id) => collection.items.some((item) => item.id === id));
    if (!ids.length) { setSelected([]); return; }
    const scope = selectedInView === filtered.length && ids.length === filtered.length ? "all matching records" : `${ids.length} selected records`;
    if (!window.confirm(`Delete ${scope} from ${collection.label}? Related references will be detached or removed where necessary. This cannot be undone. Export a workspace backup first if you may need these records.`)) return;
    setBusy(true); setError(""); setNotice("");
    try {
      await deleteRecords(ids);
      setSelected((current) => current.filter((id) => !ids.includes(id)));
      setNotice(`${ids.length} record${ids.length === 1 ? "" : "s"} deleted.`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The selected records could not be deleted.");
    } finally { setBusy(false); }
  }

  return <div className="space-y-6">
    <header className="rounded-3xl border border-[#DDE8DF] bg-[linear-gradient(125deg,#F2F8F3_0%,#FFFFFF_58%,#F5F7F2_100%)] p-6 sm:p-8">
      <p className="text-[11px] font-bold uppercase tracking-[.18em] text-[var(--core-color-accent-hover)]">WORKSPACE ADMINISTRATION</p>
      <h2 className="mt-2 text-3xl font-semibold tracking-tight">Manage your data.</h2>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--core-color-text-secondary)]">Edit individual records, select several, or select every matching record in a collection. Changes are saved through your workspace sync.</p>
      <p className="mt-3 text-xs text-[var(--core-color-text-secondary)]">For account access, teammates and website connections, use their dedicated management screens. This page manages business records, not subscription or audit history.</p>
    </header>
    <section className="rounded-2xl border border-[var(--core-color-border-default)] bg-white p-4 sm:p-5">
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(14rem,.7fr)]">
        <label className="text-xs font-semibold text-[var(--core-color-text-secondary)]">Record collection
          <select className="fos-field mt-2" value={collection?.key || ""} onChange={(event) => { setCollectionKey(event.target.value); setSelected([]); setQuery(""); }}>
            {collections.map((item) => <option key={item.key} value={item.key}>{item.label} · {item.items.length}</option>)}
          </select>
        </label>
        <label className="text-xs font-semibold text-[var(--core-color-text-secondary)]">Search this collection
          <input className="fos-field mt-2" type="search" value={query} onChange={(event) => { setQuery(event.target.value); setSelected([]); }} placeholder="Search records…" />
        </label>
      </div>
      {collection && <div className="mt-4 flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => setSelected((current) => allInViewSelected ? current.filter((id) => !filtered.some((record) => record.id === id)) : [...new Set([...current, ...filtered.map((record) => record.id)])])} className="rounded-lg border border-[#DDE3DD] px-3 py-2 text-xs font-semibold">{allInViewSelected ? "Clear visible selection" : "Select all matching"}</button>
        <span className="text-xs text-[var(--core-color-text-secondary)]" aria-live="polite">{selectedInView} selected · {filtered.length} matching · {collection.items.length} total</span>
        <button type="button" disabled={!selected.length || busy} onClick={() => void deleteSelected()} className="ml-auto rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40">Delete selected ({selected.length})</button>
      </div>}
      {error && <p role="alert" className="mt-3 rounded-lg bg-red-50 p-3 text-xs text-red-700">{error}</p>}
      {notice && <p role="status" className="mt-3 rounded-lg bg-[#EFF8F1] p-3 text-xs text-[var(--core-color-accent-hover)]">{notice}</p>}
      <div className="mt-4 overflow-x-auto rounded-xl border border-[var(--core-color-border-default)]">
        <table className="w-full min-w-[38rem] text-left text-xs">
          <thead className="bg-[var(--core-color-canvas)] text-[var(--core-color-text-secondary)]"><tr>
            <th className="w-10 px-3 py-3"><input type="checkbox" aria-label="Select all matching records" checked={allInViewSelected} onChange={() => setSelected((current) => allInViewSelected ? current.filter((id) => !filtered.some((record) => record.id === id)) : [...new Set([...current, ...filtered.map((record) => record.id)])])} /></th>
            <th className="px-3 py-3 font-semibold">Record</th><th className="px-3 py-3 font-semibold">Details</th><th className="px-3 py-3 font-semibold">ID</th><th className="px-3 py-3 text-right font-semibold">Actions</th>
          </tr></thead>
          <tbody>
            {filtered.map((record) => <tr key={String(record.id)} className="border-t border-[#EEEDE9]">
              <td className="px-3 py-3"><input type="checkbox" aria-label={`Select ${displayName(record)}`} checked={selected.includes(record.id)} onChange={(event) => setSelected((current) => event.target.checked ? [...current, record.id] : current.filter((id) => id !== record.id))} /></td>
              <td className="px-3 py-3 font-semibold text-[#30332F]">{displayName(record)}</td>
              <td className="max-w-[24rem] truncate px-3 py-3 text-[var(--core-color-text-secondary)]">{Object.entries(record).filter(([key, value]) => key !== "id" && (typeof value === "string" || typeof value === "number" || typeof value === "boolean")).slice(0,3).map(([key,value]) => `${labelFor(key)}: ${String(value)}`).join(" · ") || "—"}</td>
              <td className="px-3 py-3 font-mono text-[#818981]">{record.id}</td>
              <td className="px-3 py-3 text-right"><button type="button" onClick={() => openEditor(record)} className="rounded-lg border border-[#DDE3DD] px-3 py-2 font-semibold text-[var(--core-color-accent-hover)] hover:bg-[#F4F8F5]">Edit</button></td>
            </tr>)}
            {!filtered.length && <tr><td colSpan={5} className="px-4 py-10 text-center text-[var(--core-color-text-secondary)]">No records in this collection match your search.</td></tr>}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-[11px] leading-5 text-[#7A817B]">“Select all matching” selects the filtered collection, not records hidden by your search. Use a workspace backup before large deletions.</p>
    </section>
    {editing && collection && <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/40 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) setEditing(null); }}>
      <section role="dialog" aria-modal="true" aria-labelledby="workspace-record-editor-title" className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-7">
        <div className="flex items-start justify-between gap-3"><div><p className="text-[11px] font-bold uppercase tracking-[.16em] text-[var(--core-color-accent-hover)]">{collection.label}</p><h3 id="workspace-record-editor-title" className="mt-1 text-xl font-semibold">Edit {displayName(editing)}</h3><p className="mt-1 text-xs text-[var(--core-color-text-secondary)]">Record ID {editing.id} is fixed and cannot be changed.</p></div><button type="button" disabled={busy} onClick={() => setEditing(null)} aria-label="Close editor" className="rounded-lg border border-[var(--core-color-border-default)] px-3 py-2 text-sm">✕</button></div>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {Object.entries(draft).filter(([key]) => key !== "id").map(([key,value]) => <label key={key} className="block min-w-0 text-xs font-semibold text-[var(--core-color-text-secondary)]">{labelFor(key)}
            {value !== null && typeof value === "object" ? <textarea rows={4} value={complexFields[key] ?? JSON.stringify(value,null,2)} onChange={(event) => setComplexFields((current) => ({ ...current, [key]: event.target.value }))} className="fos-field mt-2 font-mono text-[11px]" /> :
              key === "file" ? <p className="mt-2 rounded-lg bg-[var(--core-color-canvas)] p-3 text-[11px] font-normal text-[var(--core-color-text-secondary)]">File metadata is managed by the secure upload controls and cannot be edited here.</p> :
              typeof value === "boolean" ? <select className="fos-field mt-2" value={String(value)} onChange={(event) => setDraft((current) => ({ ...current, [key]: event.target.value === "true" }))}><option value="true">Yes</option><option value="false">No</option></select> :
              <input className="fos-field mt-2" type={typeof value === "number" || /(?:Id|amount|value|fee|hours|price|paid|quantity|unitPrice|sizeBytes|revisions|count|rate)$/i.test(key) ? "number" : "text"} value={value === null || value === undefined ? "" : String(value)} onChange={(event) => setDraft((current) => ({ ...current, [key]: event.target.value === "" ? (value === null ? null : "") : (typeof value === "number" || /(?:Id|amount|value|fee|hours|price|paid|quantity|unitPrice|sizeBytes|revisions|count|rate)$/i.test(key) ? Number(event.target.value) : event.target.value) }))} />}
          </label>)}
        </div>
        <div className="mt-6 flex flex-wrap justify-end gap-2"><button type="button" disabled={busy} onClick={() => setEditing(null)} className="rounded-lg border border-[var(--core-color-border-default)] px-4 py-2.5 text-xs font-semibold">Cancel</button><button type="button" disabled={busy} onClick={() => void saveEdit()} className="rounded-lg bg-[var(--core-color-accent-hover)] px-4 py-2.5 text-xs font-semibold text-white disabled:opacity-50">{busy ? "Saving…" : "Save changes"}</button></div>
      </section>
    </div>}
  </div>;
}

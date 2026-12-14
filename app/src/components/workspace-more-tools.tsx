export function WorkspaceMoreTools({ onNavigate }: { onNavigate: (target: string) => void }) {
  const items = [
    { title: "Organization Map", body: "People, tools and access.", target: "Organization Map" },
    { title: "Proposals & documents", body: "Prepare client proposals and print-ready project documents.", target: "Proposals" },
    { title: "Time & project performance", body: "Track work sessions, labour cost and estimated project contribution.", target: "Time & Profit" },
    { title: "Pricing setup", body: "Set your hourly floor, project estimate and margin assumptions.", target: "Pricing" },
    { title: "Scope control", body: "Record extra requests and track approval evidence.", target: "Scope Control" },
    { title: "Business expenses", body: "Record direct project costs and overheads.", target: "Expenses" },
    { title: "Website Connect", body: "Connect website enquiries to one shared inbox and your CRM.", target: "Website Connect" },
    { title: "Data management", body: "Edit individual records and select all matching records for safe bulk actions.", target: "Data Management" },
  ];

  return (
    <div className="space-y-6">
      <div className="mb-7 max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-[.18em] text-[#059669]">TOOLS WHEN YOU NEED THEM</p>
        <h2 className="mt-2 text-3xl font-semibold tracking-tight">Everything else, out of your way.</h2>
        <p className="mt-3 text-sm leading-6 text-[#62635F]">The main workflow stays focused on projects. Open these supporting tools when a specific job calls for them.</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {items.map((item) => <button key={item.target} onClick={() => onNavigate(item.target)} className="rounded-2xl border border-[#E2E1DC] bg-white p-6 text-left transition hover:border-[#059669]/30">
          <span className="text-base font-semibold">{item.title}</span>
          <span className="mt-2 block text-sm leading-6 text-[#62635F]">{item.body}</span>
          <span className="mt-5 block text-xs font-semibold text-[#059669]">Open tool ↗</span>
        </button>)}
      </div>
    </div>
  );
}

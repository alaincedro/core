type WorkspaceAccessWatchOptions = {
  organizationId: string;
  session: number;
  isCurrent: () => boolean;
  getSignature: () => string | null;
  isValidProjection: (data: unknown) => boolean;
  onRevoked: () => void;
  onChanged: () => void;
};

export function watchWorkspaceAccess(options: WorkspaceAccessWatchOptions) {
  let checking = false;
  const check = async () => {
    if (checking || document.hidden || !options.isCurrent()) return;
    checking = true;
    try {
      const response = await fetch("/api/workspace?organizationId=" + encodeURIComponent(options.organizationId), { cache: "no-store" });
      if (!options.isCurrent()) return;
      if (response.status === 401 || response.status === 403) { options.onRevoked(); return; }
      if (!response.ok) return;
      const latest = await response.json();
      if (!options.isCurrent() || !options.isValidProjection(latest?.data)) return;
      const signature = JSON.stringify([latest.access?.complete, latest.access?.availableSections, latest.access?.capabilities]);
      const current = options.getSignature();
      if (current !== null && signature !== current) options.onChanged();
    } catch {
      // Keep the current view during transient network failures.
    } finally { checking = false; }
  };
  const interval = window.setInterval(check, 30_000);
  window.addEventListener("focus", check);
  document.addEventListener("visibilitychange", check);
  return () => {
    window.clearInterval(interval);
    window.removeEventListener("focus", check);
    document.removeEventListener("visibilitychange", check);
  };
}

import { Card } from "@higgsfield/quanta/card";
import { HistoryGrid } from "@/components/history-grid";

export function HistoryPanel() {
  return (
    <Card surface="solid" className="min-h-0 flex-1 overflow-y-auto p-4">
      <HistoryGrid />
    </Card>
  );
}

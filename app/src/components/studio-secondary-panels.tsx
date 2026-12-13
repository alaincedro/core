import { Tabs } from "@higgsfield/quanta/tabs";
import { HistoryPanel } from "@/components/history-panel";
import { HowItWorksPanel, type HowItWorksStep } from "@/components/how-it-works";

export function StudioSecondaryPanels({ steps }: { steps: HowItWorksStep[] }) {
  return (
    <>
      <Tabs.Panel value="history" className="flex min-h-0 flex-1 flex-col pt-0">
        <HistoryPanel />
      </Tabs.Panel>
      <Tabs.Panel value="how-it-works" className="flex min-h-0 flex-1 flex-col pt-0">
        <HowItWorksPanel steps={steps} />
      </Tabs.Panel>
    </>
  );
}

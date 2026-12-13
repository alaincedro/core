import type { ReactNode } from "react";
import { Card } from "@higgsfield/quanta/card";
import { Typography } from "@higgsfield/quanta/typography";

export type HowItWorksStep = {
  title: string;
  description: string;
  preview: ReactNode;
};

type HowItWorksGridProps = {
  steps: HowItWorksStep[];
  gridClassName?: string;
  previewClassName: string;
};

export function HowItWorksGrid({
  steps,
  gridClassName = "grid gap-10 md:grid-cols-3",
  previewClassName,
}: HowItWorksGridProps) {
  return (
    <div className={gridClassName}>
      {steps.map((step, index) => (
        <div key={step.title} className="flex flex-col gap-4">
          <div className={previewClassName}>{step.preview}</div>
          <div className="flex flex-col gap-2">
            <Typography as="h3" variant="accent-xs-bold" color="primary" className="uppercase">
              {index + 1}. {step.title}
            </Typography>
            <Typography as="p" variant="body-sm-regular" color="secondary">
              {step.description}
            </Typography>
          </div>
        </div>
      ))}
    </div>
  );
}

export function HowItWorksPanel({ steps }: { steps: HowItWorksStep[] }) {
  return (
    <Card surface="solid" className="min-h-0 flex-1 overflow-y-auto p-6">
      <section className="flex flex-col gap-8">
        <header className="flex items-center justify-between gap-4">
          <Typography as="h2" variant="accent-lg-bold" color="primary" className="uppercase">
            How it works{" "}
            <span className="text-q-text-brand">in 3 steps</span>
          </Typography>
        </header>
        <HowItWorksGrid
          steps={steps}
          previewClassName="h-60 overflow-hidden rounded-q-400 bg-q-transparent-light-05"
        />
      </section>
    </Card>
  );
}

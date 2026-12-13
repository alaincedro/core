import type { ReactNode } from "react";
import { Select } from "@higgsfield/quanta/select";
import { SettingTrigger } from "@/components/setting-trigger";

export type AspectRatioOption = {
  value: string;
  title: string;
  subtitle: string;
};

type AspectRatioSelectProps = {
  options: readonly AspectRatioOption[];
  defaultValue: string;
  popupProps?: Partial<Parameters<typeof Select.Content>[0]>;
  start?: ReactNode;
};

export function AspectRatioSelect({
  options,
  defaultValue,
  popupProps,
  start,
}: AspectRatioSelectProps) {
  return (
    <Select.Root defaultValue={defaultValue}>
      <Select.Trigger bare render={<SettingTrigger label="Aspect Ratio" start={start} />}>
        <Select.Value placeholder="Select ratio" />
      </Select.Trigger>
      <Select.Content {...popupProps}>
        {options.map((ratio) => (
          <Select.Item key={ratio.value} value={ratio.value}>
            <Select.ItemContent>
              <Select.ItemText>{ratio.title}</Select.ItemText>
              <Select.ItemDescription>{ratio.subtitle}</Select.ItemDescription>
            </Select.ItemContent>
            <Select.ItemIndicator />
          </Select.Item>
        ))}
      </Select.Content>
    </Select.Root>
  );
}

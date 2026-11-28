import type { SecurityMode } from "@/contracts/models";
import { cn } from "@/lib/utils";

export interface ModeChoiceProps {
  name: string;
  value: SecurityMode;
  current: SecurityMode;
  onSelect: (mode: SecurityMode) => void;
  title: string;
  children: string;
}

export function ModeChoice({ name, value, current, onSelect, title, children }: ModeChoiceProps) {
  const selected = current === value;
  return (
    <label
      className={cn(
        "relative flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border border-border bg-background p-3 motion-safe:transition-colors hover:bg-muted has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
        selected && "border-indigo bg-lavender hover:bg-lavender",
      )}
    >
      <input type="radio" name={name} value={value} checked={selected} onChange={() => onSelect(value)} className="sr-only top-0 left-0" />
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="text-sm font-medium">
          {title}
          {selected ? <span className="ml-2 text-xs font-normal text-muted-foreground">Selected</span> : null}
        </span>
        <span className="text-xs text-muted-foreground">{children}</span>
      </span>
    </label>
  );
}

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
        "flex cursor-pointer items-start gap-3 rounded-lg border border-border bg-background p-3 transition-colors hover:bg-muted",
        selected && "border-indigo bg-lavender hover:bg-lavender",
      )}
    >
      <input type="radio" name={name} value={value} checked={selected} onChange={() => onSelect(value)} className="mt-0.5 size-4 accent-foreground" />
      <span className="flex flex-col gap-0.5">
        <span className="text-sm font-medium">
          {title}
          {selected ? <span className="ml-2 text-xs font-normal text-muted-foreground">Selected</span> : null}
        </span>
        <span className="text-xs text-muted-foreground">{children}</span>
      </span>
    </label>
  );
}

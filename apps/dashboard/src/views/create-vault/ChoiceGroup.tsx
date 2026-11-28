import { cn } from "@/lib/utils";

export interface Choice<T extends string | number> {
  value: T;
  label: string;
}

export interface ChoiceGroupProps<T extends string | number> {
  label: string;
  choices: readonly Choice<T>[];
  value: T | null;
  onChange: (value: T) => void;
}

export function ChoiceGroup<T extends string | number>({ label, choices, value, onChange }: ChoiceGroupProps<T>) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
      {choices.map((choice) => {
        const selected = choice.value === value;
        return (
          <button
            key={choice.value}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(choice.value)}
            className={cn(
              "h-9 rounded-full border px-4 text-sm font-medium transition-colors",
              selected ? "border-foreground bg-foreground text-background" : "border-input bg-background hover:bg-muted",
            )}
          >
            {choice.label}
          </button>
        );
      })}
    </div>
  );
}

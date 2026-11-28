import { Check } from "lucide-react";

import { WIZARD_STEPS } from "@/domain/vault-wizard";
import { cn } from "@/lib/utils";

export function WizardStepper({ current }: { current: number }) {
  return (
    <ol className="flex min-w-0 items-center gap-2" aria-label="Steps">
      {WIZARD_STEPS.map((step, index) => {
        const done = index < current;
        const active = index === current;
        return (
          <li key={step.id} aria-label={step.title} className="flex min-w-0 flex-1 items-center gap-2" aria-current={active ? "step" : undefined}>
            <span
              className={cn(
                "flex size-6 shrink-0 items-center justify-center rounded-full border text-xs font-medium",
                done && "border-foreground bg-foreground text-background",
                active && "border-indigo bg-lavender text-foreground",
                !done && !active && "border-input text-muted-foreground",
              )}
            >
              {done ? <Check aria-hidden className="size-3.5" /> : index + 1}
            </span>
            <span className={cn("hidden text-xs font-medium sm:inline", active ? "text-foreground" : "text-muted-foreground")}>{step.title}</span>
            {index < WIZARD_STEPS.length - 1 ? <span aria-hidden className={cn("h-px flex-1", done ? "bg-foreground" : "bg-border")} /> : null}
          </li>
        );
      })}
    </ol>
  );
}

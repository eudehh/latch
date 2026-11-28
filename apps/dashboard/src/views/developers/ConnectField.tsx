import { CopyButton } from "@/components/latch/CopyButton";

export interface ConnectFieldProps {
  label: string;
  value: string | null;
  detail?: string;
  /** Shown instead of the value when it is null. */
  missing?: string;
}

export function ConnectField({ label, value, detail, missing }: ConnectFieldProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <dt className="text-sm font-medium text-foreground">{label}</dt>
      <dd className="flex min-h-10 items-center gap-2 rounded-lg border border-input bg-muted px-3 py-2">
        {value ? (
          <>
            <span className="min-w-0 flex-1 truncate font-mono text-xs text-foreground/90" title={value}>
              {value}
            </span>
            <CopyButton value={value} label={`Copy ${label.toLowerCase()}`} />
          </>
        ) : (
          <span className="text-sm text-muted-foreground">{missing ?? "Not configured."}</span>
        )}
      </dd>
      {value && detail ? <p className="text-xs text-muted-foreground">{detail}</p> : null}
    </div>
  );
}

import { CopyButton } from "@/components/latch/CopyButton";

export function CodeBlock({ code, label }: { code: string; label: string }) {
  return (
    <div className="grid min-w-0 max-w-full grid-cols-[minmax(0,1fr)_auto] rounded-lg bg-muted">
      <pre tabIndex={0} aria-label={label} className="min-w-0 max-w-full overflow-x-auto rounded-lg p-4 font-mono text-xs leading-5 text-foreground/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
        <code>{code}</code>
      </pre>
      <div className="p-2 [&>button]:min-h-11 [&>button]:min-w-11">
        <CopyButton value={code} label={`Copy ${label}`} />
      </div>
    </div>
  );
}

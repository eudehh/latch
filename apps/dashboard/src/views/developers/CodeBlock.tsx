import { CopyButton } from "@/components/latch/CopyButton";

export function CodeBlock({ code, label }: { code: string; label: string }) {
  return (
    <div className="relative min-w-0 rounded-lg bg-muted">
      <div className="absolute top-2 right-2">
        <CopyButton value={code} label={`Copy ${label}`} />
      </div>
      <pre className="overflow-x-auto p-4 pr-10 font-mono text-xs leading-5 text-foreground/90">
        <code>{code}</code>
      </pre>
    </div>
  );
}

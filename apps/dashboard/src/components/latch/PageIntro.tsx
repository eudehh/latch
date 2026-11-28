import type { ReactNode } from "react";

/** The Medesk-style page greeting: a calm sentence, a context line, and the page's actions. */
export function PageIntro({ title, meta, actions }: { title: ReactNode; meta?: ReactNode; actions?: ReactNode }) {
  return (
    <section className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
      <div className="flex min-w-0 flex-col gap-2">
        <h1 className="text-[1.75rem] leading-[1.25] font-normal tracking-[-0.03em]">{title}</h1>
        {meta ? <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">{meta}</div> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-3">{actions}</div> : null}
    </section>
  );
}

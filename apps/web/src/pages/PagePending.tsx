import { Surface, EmptyState } from "@/ui";

/** Placeholder until a page gets its dedicated build step. Says so plainly. */
export function PagePending({ title, children }: { title: string; children: string }) {
  return (
    <Surface>
      <EmptyState title={title} seed={title}>
        {children}
      </EmptyState>
    </Surface>
  );
}

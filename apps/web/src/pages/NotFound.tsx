import { Link } from "react-router";

import { EmptyState, Surface } from "@/ui";

export function NotFound() {
  return (
    <Surface>
      <EmptyState title="This page doesn't exist" seed="404" action={<Link to="/app">Back to Overview</Link>}>
        The link may be outdated.
      </EmptyState>
    </Surface>
  );
}

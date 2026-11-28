import type { Metadata } from "next";

import { OverviewScreen } from "@/boundary/views";

export const metadata: Metadata = { title: "Overview" };

export default function Page() {
  return <OverviewScreen />;
}

import type { Metadata } from "next";

import { DevelopersScreen } from "@/boundary/views";

export const metadata: Metadata = { title: "Developers" };

export default function Page() {
  return <DevelopersScreen />;
}

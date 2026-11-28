import type { Metadata } from "next";

import { GuardianSignScreen } from "@/boundary/views";

export const metadata: Metadata = { title: "Co-sign" };

export default function Page() {
  return <GuardianSignScreen />;
}

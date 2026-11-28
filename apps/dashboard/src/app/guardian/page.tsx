import type { Metadata } from "next";

import { GuardianScreen } from "@/boundary/views";

export const metadata: Metadata = { title: "Guardian" };

export default function Page() {
  return <GuardianScreen />;
}

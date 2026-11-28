import type { Metadata } from "next";

import { PoliciesScreen } from "@/boundary/views";

export const metadata: Metadata = { title: "Policies" };

export default function Page() {
  return <PoliciesScreen />;
}

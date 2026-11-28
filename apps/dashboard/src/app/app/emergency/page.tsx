import type { Metadata } from "next";

import { EmergencyScreen } from "@/boundary/views";

export const metadata: Metadata = { title: "Emergency" };

export default function Page() {
  return <EmergencyScreen />;
}

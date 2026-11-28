import type { Metadata } from "next";

import { RequestsScreen } from "@/boundary/views";

export const metadata: Metadata = { title: "Requests" };

export default function Page() {
  return <RequestsScreen />;
}

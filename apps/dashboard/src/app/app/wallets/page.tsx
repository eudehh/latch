import type { Metadata } from "next";

import { WalletsScreen } from "@/boundary/views";

export const metadata: Metadata = { title: "Wallets" };

export default function Page() {
  return <WalletsScreen />;
}

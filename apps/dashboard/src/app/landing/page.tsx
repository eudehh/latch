import type { Metadata } from "next";

import { LandingPage } from "@/landing/LandingPage";

export const metadata: Metadata = {
  title: "Your seed leaked. Your funds didn't.",
  description: "A Solana vault with rules a stolen key can't break: trusted destinations, a daily limit, a timelock, and a guardian who can freeze and rescue.",
};

export default function Landing() {
  return <LandingPage />;
}

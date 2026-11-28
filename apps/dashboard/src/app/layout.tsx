import "@fontsource/geist-mono/400.css";
import "./globals.css";

import type { Metadata } from "next";
import { Inter } from "next/font/google";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

export const metadata: Metadata = {
  title: { default: "Latch", template: "%s · Latch" },
  description: "Self-custody with a freeze button. Your seed leaked. Your funds didn't.",
  // Machine translation mistranslates "seed" and mislabels money actions such as freeze and rescue.
  other: { google: "notranslate" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" translate="no" className={`${inter.variable} h-full antialiased`}>
      <body className="min-h-full bg-sidebar">{children}</body>
    </html>
  );
}

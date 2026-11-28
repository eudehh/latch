import "@fontsource/geist-mono/400.css";
import "./globals.css";

import type { Metadata } from "next";
import { Inter } from "next/font/google";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

export const metadata: Metadata = {
  title: { default: "Latch", template: "%s · Latch" },
  description: "Self-custody with a freeze button. Your seed leaked. Your funds didn't.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} h-full antialiased`}>
      <body className="min-h-full bg-sidebar">{children}</body>
    </html>
  );
}

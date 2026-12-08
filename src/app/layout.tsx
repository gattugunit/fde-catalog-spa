// Root layout: a Server Component wrapping every route. It owns <html>/<body>,
// global CSS, the font, and site-wide metadata.
import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { Providers } from "./providers";
import "./globals.css";

// next/font self-hosts the font at build time: no request to Google at
// runtime, and size-adjusted fallbacks prevent layout shift (CLS) on swap.
const inter = Inter({ subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  title: {
    default: "FDE Store: Gear & Hardware Catalog",
    template: "%s | FDE Store",
  },
  description: "Curated workstation essentials for engineers.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={inter.className}>
      <body className="bg-slate-50 text-slate-900 antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}

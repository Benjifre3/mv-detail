import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { marka } from "@/config/marka";
import { isLive, siteUrl } from "@/lib/env";
import "./globals.css";

const display = localFont({ src: "./fonts/gabarito.woff2", weight: "400 900", variable: "--font-cim", display: "swap" });
const text = localFont({ src: "./fonts/hanken.woff2", weight: "100 900", variable: "--font-szoveg", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: `Autókozmetika online időpontfoglalással | ${marka.nev}`, template: `%s | ${marka.nev}` },
  robots: isLive() ? undefined : { index: false, follow: false },
  openGraph: { siteName: marka.nev, locale: "hu_HU", type: "website" },
  formatDetection: { telephone: false },
};
export const viewport: Viewport = { themeColor: "#0A0A0B", colorScheme: "dark", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="hu" className={`${display.variable} ${text.variable}`}>
      <body>{children}</body>
    </html>
  );
}

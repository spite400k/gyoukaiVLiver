import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import { IBM_Plex_Sans_JP, Zen_Maru_Gothic } from "next/font/google";
import "./globals.css";

const bodyFont = IBM_Plex_Sans_JP({
  weight: ["400", "500", "600", "700"],
  subsets: ["latin", "latin-ext"],
  variable: "--font-body-loaded",
  display: "swap",
  preload: true,
});

const displayFont = Zen_Maru_Gothic({
  weight: ["500", "700"],
  subsets: ["latin"],
  variable: "--font-display-loaded",
  display: "swap",
  preload: true,
});

export const metadata: Metadata = {
  metadataBase: new URL("https://gyoukai-vliver.apps.grok.bot"),
  title: "業界Vライバー",
  description:
    "各業界で活動するVライバー / VTuber を業界マップから探せるカタログサイト",
  openGraph: {
    title: "業界Vライバー",
    description:
      "各業界で活動するVライバー / VTuber を業界マップから探せるカタログサイト",
    locale: "ja_JP",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "業界Vライバー",
    description:
      "各業界で活動するVライバー / VTuber を業界マップから探せるカタログサイト",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja">
      <body className={`${bodyFont.variable} ${displayFont.variable}`}>
        {children}
        <Analytics />
      </body>
    </html>
  );
}

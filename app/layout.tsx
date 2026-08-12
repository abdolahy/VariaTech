import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { headers } from "next/headers";
import "./globals.css";
import "./frontend-cleanup.css";
import "./industrial-redesign.css";
import "./industrial-shell.css";

const sans = Geist({
  variable: "--font-sans",
  subsets: ["latin"],
});

const mono = Geist_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
});

export async function generateMetadata(): Promise<Metadata> {
  const requestHeaders = await headers();
  const host = requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host") ?? "localhost:3000";
  const protocol = requestHeaders.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  const base = new URL(`${protocol}://${host}`);
  const title = "VARIA Drive — Recensement VFD";
  const description = "Plateforme VARIATECH de recensement, qualification et consolidation des besoins VFD.";
  return {
    metadataBase: base,
    title,
    description,
    applicationName: "VARIA Drive",
    openGraph: {
      title,
      description,
      type: "website",
      locale: "fr_FR",
      siteName: "VARIA Drive",
      images: [{ url: new URL("/og.png", base).toString(), width: 1200, height: 630, alt: "VARIA Drive — Recensement et qualification des besoins VFD" }],
    },
    twitter: { card: "summary_large_image", title, description, images: [new URL("/og.png", base).toString()] },
  };
}

export const viewport: Viewport = {
  themeColor: "#102b27",
  colorScheme: "light",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr">
      <body className={`${sans.variable} ${mono.variable}`}>{children}</body>
    </html>
  );
}

import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import "./landing-auth.css";

const sans = Geist({ variable: "--font-sans", subsets: ["latin"] });
const mono = Geist_Mono({ variable: "--font-mono", subsets: ["latin"] });

export function generateMetadata(): Metadata {
  const base = new URL("https://variatech-drive-overview.mr-abdellahcharik.chatgpt.site");
  const title = "VARIA Drive — Recensement VFD";
  const description = "Plateforme VARIATECH de recensement, qualification et suivi des besoins VFD.";
  return {
    metadataBase: base,
    title,
    description,
    applicationName: "VARIA Drive",
    openGraph: { title, description, type: "website", locale: "fr_FR", siteName: "VARIA Drive", images: [{ url: new URL("/og.png", base).toString(), width: 1200, height: 630, alt: "VARIA Drive — Recensement et qualification des besoins VFD" }] },
    twitter: { card: "summary_large_image", title, description, images: [new URL("/og.png", base).toString()] },
  };
}

export const viewport: Viewport = { themeColor: "#04141f", colorScheme: "light dark" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="fr"><body className={`${sans.variable} ${mono.variable}`}>{children}</body></html>;
}

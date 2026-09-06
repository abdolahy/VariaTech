import type { Metadata } from "next";
import { LandingPage } from "./components/landing-page";

export const metadata: Metadata = {
  title: { absolute: "VARIA Drive — Recensement VFD" },
  description: "Plateforme VARIATECH de recensement, qualification et suivi des besoins VFD.",
};

export default function Home() {
  return <LandingPage concept={2} />;
}

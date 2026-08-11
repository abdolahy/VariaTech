import type { Metadata } from "next";
import { VariatechApp } from "./components/variatech-app";

export const metadata: Metadata = {
  title: { absolute: "VARIA Drive — Recensement VFD" },
  description:
    "Plateforme de qualification et de consolidation des besoins en variateurs de vitesse.",
};

export default function Home() {
  return <VariatechApp />;
}

import type { Metadata } from "next";
import { VariatechApp } from "../features/variatech/variatech-app";

export const metadata: Metadata = {
  title: { absolute: "Portail entité — VARIA Drive" },
  description: "Déclaration et suivi des besoins en variateurs de vitesse.",
};

export default function EntityPortalPage() {
  return (
    <div className="entity-portal-scope">
      <VariatechApp requiredRole="entity" />
    </div>
  );
}

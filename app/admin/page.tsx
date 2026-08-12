import type { Metadata } from "next";
import { VariatechApp } from "../features/variatech/variatech-app";

export const metadata: Metadata = {
  title: { absolute: "Administration — VARIA Drive" },
  description: "Qualification technique et consolidation des besoins VFD.",
};

export default function AdminPortalPage() {
  return <VariatechApp requiredRole="admin" />;
}

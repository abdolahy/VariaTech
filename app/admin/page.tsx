import type { Metadata } from "next";
import { AdminEntry } from "../components/admin-entry";

export const metadata: Metadata = {
  title: { absolute: "Administration — VARIA Drive" },
  description: "Accès administrateur VARIATECH pour la qualification et la consolidation des besoins VFD.",
};

export default function AdminPortalPage() {
  return <AdminEntry />;
}

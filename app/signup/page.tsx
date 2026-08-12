import type { Metadata } from "next";
import { EntitySignupScreen } from "../components/entity-signup-screen";

export const metadata: Metadata = {
  title: { absolute: "Créer un compte — VARIA Drive" },
  description: "Création d’un compte Entité pour accéder au portail VARIA Drive.",
};

export default function SignupPage() {
  return <EntitySignupScreen />;
}

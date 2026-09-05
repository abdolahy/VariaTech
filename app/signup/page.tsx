import type { Metadata } from "next";
import { EntitySignupScreen } from "../components/entity-signup-screen";

export const metadata: Metadata = {
  title: "Créer un compte | VARIA Drive",
  description: "Demandez votre rattachement au portail entité VARIA Drive de VARIATECH Solutions.",
};

export default function SignupPage() {
  return <EntitySignupScreen />;
}

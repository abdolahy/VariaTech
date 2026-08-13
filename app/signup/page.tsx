import type { Metadata } from "next";
import { EntitySignupScreen } from "../components/entity-signup-screen";

export const metadata: Metadata = {
  title: "Créer un compte | VARIA Drive",
  description: "Créez votre compte entité pour déclarer et suivre vos besoins VFD avec VARIATECH Solutions.",
};

export default function SignupPage() {
  return <EntitySignupScreen />;
}

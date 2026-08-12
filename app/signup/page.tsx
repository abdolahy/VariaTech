import type { Metadata } from "next";
import { SignUpScreen } from "../components/sign-up-screen";

export const metadata: Metadata = {
  title: { absolute: "Demande d’accès — VARIA Drive" },
  description: "Demander un accès à la plateforme interne VARIA Drive.",
};

export default function SignUpPage() {
  return <SignUpScreen />;
}

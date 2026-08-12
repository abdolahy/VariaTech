import type { Metadata } from "next";
import { SignInScreen } from "../components/sign-in-screen";

export const metadata: Metadata = {
  title: { absolute: "Connexion — VARIA Drive" },
  description: "Connexion à la plateforme interne VARIA Drive.",
};

export default function SignInPage() {
  return <SignInScreen />;
}

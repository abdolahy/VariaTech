import type { Metadata } from "next";
import { LoginScreen } from "../components/login-screen";

export const metadata: Metadata = {
  title: { absolute: "Connexion — VARIA Drive" },
  description: "Accès sécurisé aux espaces VARIA Drive.",
};

export default function LoginPage() {
  return <LoginScreen />;
}

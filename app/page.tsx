import type { Metadata } from "next";
import { LoginScreen } from "./components/login-screen";

export const metadata: Metadata = {
  title: { absolute: "Connexion — VARIA Drive" },
  description:
    "Accès sécurisé aux espaces de recensement et de qualification VARIA Drive.",
};

export default function Home() {
  return <LoginScreen />;
}

import type { Metadata } from "next";
import { LandingPage } from "../components/landing-page";

export const metadata: Metadata = { title: { absolute: "VARIA Drive — Direction 03 · Control room" }, description: "Une direction digitale et opérationnelle pour la plateforme VARIA Drive." };
export default function ConceptThreePage() { return <LandingPage concept={3} />; }

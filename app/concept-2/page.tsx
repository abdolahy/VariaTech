import type { Metadata } from "next";
import { LandingPage } from "../components/landing-page";

export const metadata: Metadata = { title: { absolute: "VARIA Drive — Direction 02 · Clarté terrain" }, description: "Une approche éditoriale et humaine de la qualification des besoins VFD." };
export default function ConceptTwoPage() { return <LandingPage concept={2} />; }

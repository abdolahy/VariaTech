import type { RequestStatus } from "../../../../lib/types";

export const statusShort: Record<RequestStatus, string> = {
  Brouillon: "Brouillon",
  Soumise: "Soumise",
  "En vérification": "Vérification",
  "Complément requis": "Complément requis",
  "Qualification technique": "Qualification",
  "Solution proposée": "Solution proposée",
  Validée: "Validée",
  "Offre préparée": "Offre préparée",
  "Commande confirmée": "Commandée",
  Clôturée: "Clôturée",
};

export function formatNumber(value: number, decimals = 0) {
  return Number.isFinite(value)
    ? new Intl.NumberFormat("fr-FR", { maximumFractionDigits: decimals }).format(value)
    : "—";
}

export function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Non renseignée"
    : new Intl.DateTimeFormat("fr-FR", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }).format(date);
}

import type { RequestStatus, VfdRequest } from "../../../../lib/types";

export const ADMIN_UPDATE_NOTES: Partial<Record<RequestStatus, string>> = {
  "En vérification": "Votre demande est en cours de vérification.",
  "Complément requis": "Complément demandé pour poursuivre la qualification.",
  "Qualification technique": "Dossier en qualification technique.",
  "Solution proposée": "Une solution a été associée à votre besoin.",
  Validée: "Votre demande a été validée par VARIATECH.",
  "Offre préparée": "Une offre est en préparation.",
  "Commande confirmée": "Votre commande a été confirmée.",
  Clôturée: "La demande a été clôturée.",
};

export type SeenMap = Record<string, string>;

export function storageKey(userId: string) {
  return `varia-drive-notif-seen:${userId}`;
}

export const SEEN_EVENT = "varia-drive-notifs";

export function saveSeen(userId: string, seen: SeenMap) {
  window.localStorage.setItem(storageKey(userId), JSON.stringify(seen));
  window.dispatchEvent(new Event(SEEN_EVENT));
}

export function subscribeSeen(userId: string, onChange: () => void) {
  const key = storageKey(userId);
  function onStorage(event: StorageEvent) {
    if (event.key === key) onChange();
  }
  window.addEventListener("storage", onStorage);
  window.addEventListener(SEEN_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(SEEN_EVENT, onChange);
  };
}

export function readSeenSnapshot(userId: string) {
  try {
    return window.localStorage.getItem(storageKey(userId)) ?? "{}";
  } catch {
    return "{}";
  }
}

export function parseSeen(raw: string): SeenMap {
  try {
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === "object" ? (parsed as SeenMap) : {};
  } catch {
    return {};
  }
}

export function adminUpdates(requests: VfdRequest[]) {
  return [...requests]
    .filter((item) => Boolean(ADMIN_UPDATE_NOTES[item.status]))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export function unreadUpdates(requests: VfdRequest[], seen: SeenMap) {
  return adminUpdates(requests).filter((item) => seen[String(item.id)] !== item.updatedAt);
}

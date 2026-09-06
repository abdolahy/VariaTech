"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { VfdRequest } from "../../../../lib/types";
import { formatDate, statusShort } from "../lib/format";
import {
  ADMIN_UPDATE_NOTES,
  adminUpdates,
  parseSeen,
  readSeenSnapshot,
  saveSeen,
  subscribeSeen,
  unreadUpdates,
} from "../lib/notifications";
import { StatusPic, picForStatus } from "./mes-board";

export function NotificationBell({
  userId,
  requests,
  onSelect,
}: {
  userId: string;
  requests: VfdRequest[];
  onSelect: (item: VfdRequest) => void;
}) {
  const [open, setOpen] = useState(false);
  const [fresh, setFresh] = useState<string[]>([]);
  const rootRef = useRef<HTMLDivElement>(null);
  const seenRaw = useSyncExternalStore(
    (onChange) => subscribeSeen(userId, onChange),
    () => readSeenSnapshot(userId),
    () => "{}",
  );
  const seen = useMemo(() => parseSeen(seenRaw), [seenRaw]);
  const updates = useMemo(() => adminUpdates(requests).slice(0, 8), [requests]);
  const unread = useMemo(() => unreadUpdates(requests, seen), [requests, seen]);
  const unreadCount = unread.length;

  useEffect(() => {
    if (!open) return;
    function onPointer(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function markAllSeen() {
    const next = { ...seen };
    for (const item of adminUpdates(requests)) next[String(item.id)] = item.updatedAt;
    saveSeen(userId, next);
  }

  function toggle() {
    const next = !open;
    setOpen(next);
    if (next) {
      setFresh(unread.map((item) => `${item.id}:${item.updatedAt}`));
      markAllSeen();
    }
  }

  function openItem(item: VfdRequest) {
    setOpen(false);
    onSelect(item);
  }

  return (
    <div className="notif-bell" ref={rootRef}>
      <button
        type="button"
        className={`notif-trigger${unreadCount ? " has-unread" : ""}`}
        aria-label={
          unreadCount
            ? `${unreadCount} mise${unreadCount > 1 ? "s" : ""} à jour de commande`
            : "Notifications de commande"
        }
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={toggle}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <path d="M15 17h5l-1.4-1.4A2 2 0 0 1 18 14.2V11a6 6 0 1 0-12 0v3.2a2 2 0 0 1-.6 1.4L4 17h5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M9 17a3 3 0 0 0 6 0" strokeLinecap="round" />
        </svg>
        {unreadCount > 0 && (
          <b className="notif-badge">{unreadCount > 9 ? "9+" : unreadCount}</b>
        )}
      </button>
      {open && (
        <div className="notif-panel" role="dialog" aria-label="Mises à jour de commandes">
          <header>
            <div>
              <span>Notifications</span>
              <h2>Mises à jour VARIATECH</h2>
            </div>
          </header>
          {updates.length ? (
            <ul>
              {updates.map((item) => (
                <li
                  key={`${item.id}-${item.updatedAt}`}
                  className={fresh.includes(`${item.id}:${item.updatedAt}`) ? "is-fresh" : ""}
                >
                  <button type="button" onClick={() => openItem(item)}>
                    <StatusPic name={picForStatus(item.status)} size={32} />
                    <span>
                      <code>{item.reference}</code>
                      <strong>{ADMIN_UPDATE_NOTES[item.status]}</strong>
                      <em>
                        {statusShort[item.status]} · {formatDate(item.updatedAt)}
                      </em>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="notif-empty">Aucune mise à jour de commande pour le moment.</p>
          )}
        </div>
      )}
    </div>
  );
}

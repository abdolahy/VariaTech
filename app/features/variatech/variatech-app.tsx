"use client";

import { useEffect, useState } from "react";
import type {
  NewVfdRequest,
  RequestStatus,
  SessionUser,
  UserRole,
  VfdRequest,
} from "../../../lib/types";
import { apiRequest, ClientApiError } from "./client/api";
import {
  AccessScreen,
  MobileNav,
  Sidebar,
  Topbar,
} from "./components/app-shell";
import { AdminDashboard } from "./components/admin-dashboard";
import { ConsolidationView } from "./components/consolidation-view";
import { EntityDashboard } from "./components/entity-dashboard";
import { RequestPanel } from "./components/request-panel";
import { RequestWizard } from "./components/request-wizard";
import { RequestsView } from "./components/requests-view";
import type { Portal, View } from "./types";

export function VariatechApp({ requiredRole }: { requiredRole: UserRole }) {
  const [session, setSession] = useState<SessionUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [fatalError, setFatalError] = useState<{
    message: string;
    status: number;
    requestId?: string;
  } | null>(null);
  const [view, setView] = useState<View>(
    requiredRole === "admin" ? "pilotage" : "dashboard",
  );
  const [requests, setRequests] = useState<VfdRequest[]>([]);
  const [selected, setSelected] = useState<VfdRequest | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [toast, setToast] = useState("");
  const portal: Portal = requiredRole;

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const sessionData = await apiRequest<{ user: SessionUser }>(
          "/api/session",
        );
        if (sessionData.user.role !== requiredRole) {
          if (!active) return;
          setSession(sessionData.user);
          setFatalError({
            status: 403,
            message:
              requiredRole === "admin"
                ? "Votre compte ne dispose pas des droits d’administration VARIATECH."
                : "Ce compte administrateur doit utiliser l’espace VARIATECH.",
          });
          return;
        }
        const requestData = await apiRequest<{ requests: VfdRequest[] }>(
          "/api/requests",
        );
        if (!active) return;
        setSession(sessionData.user);
        setView(requiredRole === "admin" ? "pilotage" : "dashboard");
        setRequests(requestData.requests);
      } catch (error) {
        if (!active) return;
        const apiError =
          error instanceof ClientApiError
            ? error
            : new ClientApiError("Une erreur inattendue est survenue.", 500);
        setFatalError({
          message: apiError.message,
          status: apiError.status,
          requestId: apiError.requestId,
        });
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [requiredRole]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (!session || requiredRole !== "entity") return;
    const timer = window.setInterval(async () => {
      try {
        const requestData = await apiRequest<{ requests: VfdRequest[] }>("/api/requests");
        setRequests(requestData.requests);
        setSelected((current) =>
          current
            ? requestData.requests.find((item) => item.id === current.id) ?? current
            : current,
        );
      } catch {
        // Keep the last known file if a refresh fails.
      }
    }, 25000);
    return () => window.clearInterval(timer);
  }, [requiredRole, session]);

  async function updateStatus(item: VfdRequest, status: RequestStatus) {
    try {
      const data = await apiRequest<{ request: VfdRequest }>("/api/requests", {
        method: "PATCH",
        body: JSON.stringify({ id: item.id, status }),
      });
      setRequests((current) =>
        current.map((request) =>
          request.id === item.id ? data.request : request,
        ),
      );
      setSelected(data.request);
      setToast("La demande a été mise à jour.");
      return true;
    } catch (error) {
      setToast(
        error instanceof Error ? error.message : "La mise à jour a échoué.",
      );
      return false;
    }
  }

  async function addRequest(input: NewVfdRequest, submissionId: string) {
    const data = await apiRequest<{ request: VfdRequest; repeated?: boolean }>(
      "/api/requests",
      {
        method: "POST",
        headers: { "x-idempotency-key": submissionId },
        body: JSON.stringify(input),
      },
    );
    setRequests((current) =>
      current.some((item) => item.id === data.request.id)
        ? current.map((item) =>
            item.id === data.request.id ? data.request : item,
          )
        : [data.request, ...current],
    );
    setToast(`Demande ${data.request.reference} soumise avec succès.`);
    setFormOpen(false);
    setView("requests");
    return Boolean(data.repeated);
  }

  function navigate(next: View) {
    setView(next);
    setSelected(null);
  }

  if (loading) return <AccessScreen loading />;
  if (fatalError || !session)
    return (
      <AccessScreen
        error={fatalError ?? { message: "Session indisponible.", status: 500 }}
      />
    );

  return (
    <div className={`app-shell portal-${portal}`}>
      <Sidebar
        portal={portal}
        view={view}
        user={session}
        onView={navigate}
        onNew={() => setFormOpen(true)}
      />
      <main className="main-area">
        <Topbar
          portal={portal}
          user={session}
          requests={requests}
          onNew={() => setFormOpen(true)}
          onSelect={setSelected}
        />
        <div className="content-wrap">
          {portal === "entity" ? (
            <>
              {view === "dashboard" && (
                <EntityDashboard
                  user={session}
                  requests={requests}
                  onViewAll={() => setView("requests")}
                  onSelect={setSelected}
                  onNew={() => setFormOpen(true)}
                />
              )}
              {view === "requests" && (
                <RequestsView
                  requests={requests}
                  admin={false}
                  onSelect={setSelected}
                />
              )}
            </>
          ) : (
            <>
              {view === "pilotage" && (
                <AdminDashboard
                  requests={requests}
                  onSelect={setSelected}
                  onViewAll={() => setView("qualification")}
                />
              )}
              {view === "qualification" && (
                <RequestsView
                  requests={requests}
                  admin
                  onSelect={setSelected}
                />
              )}
              {view === "consolidation" && (
                <ConsolidationView requests={requests} />
              )}
            </>
          )}
        </div>
      </main>
      <MobileNav portal={portal} view={view} onView={navigate} />
      {formOpen && (
        <RequestWizard
          user={session}
          onClose={() => setFormOpen(false)}
          onSubmit={addRequest}
        />
      )}
      {selected && (
        <RequestPanel
          item={selected}
          admin={portal === "admin"}
          onClose={() => setSelected(null)}
          onUpdate={updateStatus}
        />
      )}
      {toast && (
        <div className="toast" role="status">
          <span aria-hidden="true">✓</span>
          {toast}
        </div>
      )}
    </div>
  );
}

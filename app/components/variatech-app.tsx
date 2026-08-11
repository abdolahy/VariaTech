"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { demoCatalogue, demoRequests } from "../../lib/demo-data";
import type { CatalogueItem, NewVfdRequest, RequestStatus, VfdRequest } from "../../lib/types";
import { REQUEST_STATUSES } from "../../lib/types";

type Portal = "entity" | "admin";
type EntityView = "dashboard" | "requests" | "catalogue";
type AdminView = "pilotage" | "qualification" | "consolidation" | "catalogue";
type View = EntityView | AdminView;

const statusShort: Record<RequestStatus, string> = {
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

const formatNumber = (value: number, decimals = 0) =>
  new Intl.NumberFormat("fr-FR", { maximumFractionDigits: decimals }).format(value);

const formatDate = (value: string) =>
  new Intl.DateTimeFormat("fr-FR", { day: "2-digit", month: "short", year: "numeric" }).format(new Date(value));

const blankRequest: NewVfdRequest = {
  site: "Jorf Lasfar",
  entity: "",
  workshop: "",
  unit: "",
  requesterName: "",
  requesterRole: "",
  email: "",
  phone: "",
  equipmentTag: "",
  equipmentName: "",
  application: "Pompe",
  needType: "Nouveau VFD",
  motorPowerKw: 0,
  nominalVoltageV: 0,
  nominalCurrentA: 0,
  frequencyHz: 50,
  speedRpm: 0,
  motorType: "Asynchrone",
  motorCount: 1,
  supplyVoltageV: 0,
  outputVoltageV: 0,
  requiredCurrentA: 0,
  minOutputFrequencyHz: 0,
  maxOutputFrequencyHz: 50,
  network: "",
  overloadPercent: 150,
  neutralSystem: "",
  motorCableLengthM: 0,
  controlMode: "Vectoriel sans capteur",
  commandLocation: "Distante",
  protocol: "Modbus TCP",
  dcsController: "",
  installation: "Intérieure — armoire",
  ambientTemperatureC: 40,
  altitudeM: 0,
  ambientHumidityPercent: 0,
  availableDimensions: "",
  ipRating: "IP54",
  quantity: 1,
  criticality: "Moyenne",
  desiredDate: "",
  equipmentState: "En service",
  shutdownPossible: false,
  electricalDiagrams: false,
  commissioning: false,
  training: false,
  spareParts: false,
  comments: "",
  options: [],
  attachments: [],
};

export function VariatechApp() {
  const [portal, setPortal] = useState<Portal>("entity");
  const [view, setView] = useState<View>("dashboard");
  const [requests, setRequests] = useState<VfdRequest[]>(demoRequests);
  const [catalogue, setCatalogue] = useState<CatalogueItem[]>(demoCatalogue);
  const [selected, setSelected] = useState<VfdRequest | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<CatalogueItem | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [toast, setToast] = useState("");

  useEffect(() => {
    Promise.all([
      fetch("/api/requests").then((response) => response.ok ? response.json() : Promise.reject()),
      fetch("/api/catalogue").then((response) => response.ok ? response.json() : Promise.reject()),
    ]).then(([requestData, catalogueData]) => {
      if (requestData.requests?.length) setRequests(requestData.requests);
      if (catalogueData.items?.length) setCatalogue(catalogueData.items);
    }).catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  function changePortal(next: Portal) {
    setPortal(next);
    setView(next === "entity" ? "dashboard" : "pilotage");
    setSelected(null);
  }

  async function updateStatus(item: VfdRequest, status: RequestStatus, assignedProduct?: string) {
    const optimistic = { ...item, status, ...(assignedProduct !== undefined ? { assignedProduct } : {}) };
    setRequests((current) => current.map((request) => request.id === item.id ? optimistic : request));
    setSelected(optimistic);
    try {
      const response = await fetch("/api/requests", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id: item.id, status, assignedProduct }),
      });
      if (!response.ok) throw new Error();
      const data = await response.json();
      setRequests((current) => current.map((request) => request.id === item.id ? data.request : request));
      setSelected(data.request);
      setToast("La demande a été mise à jour.");
    } catch {
      setToast("Mise à jour enregistrée dans la démonstration locale.");
    }
  }

  async function addRequest(input: NewVfdRequest) {
    try {
      const response = await fetch("/api/requests", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(input),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setRequests((current) => [data.request, ...current]);
      setToast(`Demande ${data.request.reference} soumise avec succès.`);
    } catch {
      const nextId = Math.max(...requests.map((item) => item.id), 0) + 1;
      const now = new Date().toISOString();
      const fallback: VfdRequest = {
        ...input,
        id: nextId,
        reference: `VFD-${new Date().getFullYear()}-${String(nextId + 42).padStart(4, "0")}`,
        status: "Soumise",
        createdAt: now,
        updatedAt: now,
      };
      setRequests((current) => [fallback, ...current]);
      setToast(`Demande ${fallback.reference} ajoutée à la démonstration.`);
    }
    setFormOpen(false);
    setView("requests");
  }

  return (
    <div className="app-shell">
      <Sidebar portal={portal} view={view} onView={setView} onPortal={changePortal} onNew={() => setFormOpen(true)} />
      <main className="main-area">
        <Topbar portal={portal} onPortal={changePortal} onNew={() => setFormOpen(true)} />
        <div className="content-wrap">
          {portal === "entity" ? (
            <>
              {view === "dashboard" && <EntityDashboard requests={requests} onNew={() => setFormOpen(true)} onSelect={setSelected} />}
              {view === "requests" && <RequestsView requests={requests} admin={false} onNew={() => setFormOpen(true)} onSelect={setSelected} />}
              {view === "catalogue" && <CatalogueView items={catalogue} admin={false} onSelect={setSelectedProduct} />}
            </>
          ) : (
            <>
              {view === "pilotage" && <AdminDashboard requests={requests} onSelect={setSelected} onViewAll={() => setView("qualification")} />}
              {view === "qualification" && <RequestsView requests={requests} admin onNew={() => undefined} onSelect={setSelected} />}
              {view === "consolidation" && <ConsolidationView requests={requests} />}
              {view === "catalogue" && <CatalogueView items={catalogue} admin onSelect={setSelectedProduct} />}
            </>
          )}
        </div>
      </main>
      {formOpen && <RequestWizard onClose={() => setFormOpen(false)} onSubmit={addRequest} />}
      {selected && <RequestPanel item={selected} admin={portal === "admin"} catalogue={catalogue} onClose={() => setSelected(null)} onUpdate={updateStatus} />}
      {selectedProduct && <ProductPanel item={selectedProduct} admin={portal === "admin"} onClose={() => setSelectedProduct(null)} />}
      {toast && <div className="toast" role="status"><span>✓</span>{toast}</div>}
    </div>
  );
}

function Logo() {
  return (
    <div className="brand">
      <span className="brand-mark" aria-hidden="true"><i /><i /><i /></span>
      <span><strong>VARIA</strong><b>DRIVE</b></span>
    </div>
  );
}

function Sidebar({ portal, view, onView, onPortal, onNew }: {
  portal: Portal;
  view: View;
  onView: (view: View) => void;
  onPortal: (portal: Portal) => void;
  onNew: () => void;
}) {
  const entityNav: { key: EntityView; icon: string; label: string }[] = [
    { key: "dashboard", icon: "⌂", label: "Vue d’ensemble" },
    { key: "requests", icon: "≡", label: "Mes demandes" },
    { key: "catalogue", icon: "◇", label: "Catalogue VFD" },
  ];
  const adminNav: { key: AdminView; icon: string; label: string }[] = [
    { key: "pilotage", icon: "⌂", label: "Pilotage" },
    { key: "qualification", icon: "≡", label: "Qualification" },
    { key: "consolidation", icon: "▥", label: "Consolidation" },
    { key: "catalogue", icon: "◇", label: "Référentiel" },
  ];
  const nav = portal === "entity" ? entityNav : adminNav;

  return (
    <aside className="sidebar">
      <div className="sidebar-top"><Logo /><span className="solution-label">VARIATECH SOLUTIONS</span></div>
      <div className="portal-switch" aria-label="Choisir un portail">
        <button className={portal === "entity" ? "active" : ""} onClick={() => onPortal("entity")}>Entité</button>
        <button className={portal === "admin" ? "active" : ""} onClick={() => onPortal("admin")}>Administration</button>
      </div>
      {portal === "entity" && <button className="primary sidebar-cta" onClick={onNew}><span>＋</span> Nouvelle demande</button>}
      <nav className="side-nav" aria-label="Navigation principale">
        <p>{portal === "entity" ? "MON ESPACE" : "ESPACE VARIATECH"}</p>
        {nav.map((item) => (
          <button key={item.key} className={view === item.key ? "active" : ""} onClick={() => onView(item.key)}>
            <span aria-hidden="true">{item.icon}</span>{item.label}
            {item.key === "qualification" && <em>4</em>}
          </button>
        ))}
      </nav>
      <div className="side-bottom">
        <button><span>?</span> Centre d’aide</button>
        <div className="user-card">
          <div className="avatar">YA</div>
          <div><strong>{portal === "entity" ? "Youssef El Amrani" : "Nadia Berrada"}</strong><small>{portal === "entity" ? "OCP — Laverie" : "Ingénierie VARIATECH"}</small></div>
          <span>⋮</span>
        </div>
      </div>
    </aside>
  );
}

function Topbar({ portal, onPortal, onNew }: { portal: Portal; onPortal: (portal: Portal) => void; onNew: () => void }) {
  return (
    <header className="topbar">
      <div className="mobile-brand"><Logo /></div>
      <div className="crumb"><span>Jorf Lasfar</span><b>/</b>{portal === "entity" ? "Portail Entité" : "Administration VARIATECH"}</div>
      <div className="top-actions">
        {portal === "entity" && <button className="top-new" onClick={onNew}>＋ <span>Nouvelle demande</span></button>}
        <button className="icon-button" aria-label="Notifications"><span>•</span>♢</button>
        <button className="mobile-switch" onClick={() => onPortal(portal === "entity" ? "admin" : "entity")}>{portal === "entity" ? "Admin" : "Entité"}</button>
      </div>
    </header>
  );
}

function SectionTitle({ eyebrow, title, description, action }: { eyebrow?: string; title: string; description: string; action?: React.ReactNode }) {
  return (
    <div className="section-title">
      <div>{eyebrow && <span className="eyebrow">{eyebrow}</span>}<h1>{title}</h1><p>{description}</p></div>
      {action}
    </div>
  );
}

function EntityDashboard({ requests, onNew, onSelect }: { requests: VfdRequest[]; onNew: () => void; onSelect: (item: VfdRequest) => void }) {
  const totalUnits = requests.reduce((sum, item) => sum + item.quantity, 0);
  const totalPower = requests.reduce((sum, item) => sum + item.motorPowerKw * item.quantity, 0);
  const active = requests.filter((item) => !["Clôturée", "Commande confirmée"].includes(item.status)).length;
  return (
    <>
      <SectionTitle
        eyebrow="PORTAIL ENTITÉ"
        title="Bonjour Youssef,"
        description="Suivez vos besoins VFD et transmettez des spécifications complètes à VARIATECH."
        action={<button className="primary desktop-action" onClick={onNew}>＋ Créer une demande</button>}
      />
      <div className="metric-grid">
        <Metric label="Demandes actives" value={String(active)} trend="2 à compléter" tone="orange" icon="↗" />
        <Metric label="VFD recensés" value={String(totalUnits)} trend="Toutes puissances" tone="green" icon="∑" />
        <Metric label="Puissance cumulée" value={`${formatNumber(totalPower, 1)} kW`} trend="Calcul exact" tone="blue" icon="ϟ" />
        <Metric label="Demandes validées" value={String(requests.filter((item) => ["Validée", "Offre préparée", "Commande confirmée", "Clôturée"].includes(item.status)).length)} trend="Derniers 30 jours" tone="violet" icon="✓" />
      </div>
      <div className="dashboard-grid">
        <section className="card span-2">
          <div className="card-head"><div><h2>Demandes récentes</h2><p>Derniers besoins transmis par votre entité</p></div><button className="link-button">Voir toutes →</button></div>
          <RequestTable rows={requests.slice(0, 4)} onSelect={onSelect} compact />
        </section>
        <section className="card action-card">
          <span className="action-kicker">NOUVEAU BESOIN</span>
          <div className="vfd-illustration" aria-hidden="true"><div className="vfd-screen">50.0</div><i /><i /><i /></div>
          <h2>Préparez votre demande VFD</h2>
          <p>Rassemblez la plaque moteur, les caractéristiques du réseau et les conditions d’installation.</p>
          <button className="secondary" onClick={onNew}>Commencer le recensement <span>→</span></button>
          <small><b>01</b> Identification <b>02</b> Technique <b>03</b> Validation</small>
        </section>
      </div>
      <section className="card workflow-card">
        <div className="card-head"><div><h2>Parcours d’une demande</h2><p>Une visibilité claire, de la saisie jusqu’à la commande</p></div><span className="live-tag"><i /> Workflow actif</span></div>
        <div className="workflow">
          {[
            ["1", "Demande soumise", "Spécifications envoyées"],
            ["2", "Vérification", "Contrôle de complétude"],
            ["3", "Qualification", "Analyse VARIATECH"],
            ["4", "Solution proposée", "Référence adaptée"],
            ["5", "Validation & offre", "Prête à commander"],
          ].map(([n, label, text], index) => <div className={index < 3 ? "done" : ""} key={n}><span>{index < 2 ? "✓" : n}</span><strong>{label}</strong><small>{text}</small></div>)}
        </div>
      </section>
    </>
  );
}

function Metric({ label, value, trend, tone, icon }: { label: string; value: string; trend: string; tone: string; icon: string }) {
  return (
    <div className="metric-card">
      <div className={`metric-icon ${tone}`}>{icon}</div>
      <div><span>{label}</span><strong>{value}</strong><small>{trend}</small></div>
    </div>
  );
}

function RequestsView({ requests, admin, onNew, onSelect }: { requests: VfdRequest[]; admin: boolean; onNew: () => void; onSelect: (item: VfdRequest) => void }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("Tous les statuts");
  const filtered = requests.filter((item) => {
    const matchesQuery = `${item.reference} ${item.equipmentTag} ${item.entity} ${item.application}`.toLowerCase().includes(query.toLowerCase());
    return matchesQuery && (status === "Tous les statuts" || item.status === status);
  });
  return (
    <>
      <SectionTitle
        eyebrow={admin ? "QUALIFICATION TECHNIQUE" : "RECENSEMENT VFD"}
        title={admin ? "Demandes à analyser" : "Mes demandes"}
        description={admin ? "Vérifiez les spécifications et associez la solution VARIATECH adaptée." : "Consultez, filtrez et suivez l’avancement de chaque besoin transmis."}
        action={!admin ? <button className="primary" onClick={onNew}>＋ Nouvelle demande</button> : <button className="outline-button">⇩ Exporter</button>}
      />
      <section className="card table-card">
        <div className="filters">
          <label className="search-field"><span>⌕</span><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Rechercher une référence, un tag, une entité…" /></label>
          <select value={status} onChange={(e) => setStatus(e.target.value)}><option>Tous les statuts</option>{REQUEST_STATUSES.map((item) => <option key={item}>{item}</option>)}</select>
          <select defaultValue="Toutes les tensions"><option>Toutes les tensions</option><option>400 V</option><option>660 V</option><option>690 V</option></select>
          <span className="result-count">{filtered.length} demande{filtered.length > 1 ? "s" : ""}</span>
        </div>
        <RequestTable rows={filtered} onSelect={onSelect} admin={admin} />
      </section>
    </>
  );
}

function RequestTable({ rows, onSelect, compact = false, admin = false }: { rows: VfdRequest[]; onSelect: (item: VfdRequest) => void; compact?: boolean; admin?: boolean }) {
  return (
    <div className="table-scroll">
      <table className="request-table">
        <thead><tr><th>Référence</th>{admin && <th>Entité</th>}<th>Équipement</th><th>Caractéristiques</th><th>Qté</th><th>Échéance</th><th>Statut</th><th /></tr></thead>
        <tbody>{rows.map((item) => (
          <tr key={item.id} onClick={() => onSelect(item)}>
            <td><strong>{item.reference}</strong><small>{formatDate(item.createdAt)}</small></td>
            {admin && <td><strong>{item.entity.replace("OCP — ", "")}</strong><small>{item.workshop}</small></td>}
            <td><strong>{item.equipmentTag}</strong><small>{item.application}</small></td>
            <td><strong>{formatNumber(item.motorPowerKw, 1)} kW</strong><small>{formatNumber(item.nominalVoltageV)} V · {item.protocol}</small></td>
            <td><strong>{item.quantity}</strong></td>
            <td><strong>{formatDate(item.desiredDate)}</strong><small className={`criticality ${item.criticality.toLowerCase()}`}>{item.criticality}</small></td>
            <td><StatusBadge status={item.status} /></td>
            <td><button className="row-action" aria-label={`Ouvrir ${item.reference}`}>→</button></td>
          </tr>
        ))}</tbody>
      </table>
      {!rows.length && <div className="empty-state"><span>⌕</span><strong>Aucune demande trouvée</strong><p>Modifiez les filtres pour élargir les résultats.</p></div>}
      {compact && rows.length > 0 && <div className="table-footer">Données consolidées au {formatDate(new Date().toISOString())}</div>}
    </div>
  );
}

function StatusBadge({ status }: { status: RequestStatus }) {
  const tone = status === "Complément requis" ? "warning" : ["Validée", "Commande confirmée", "Clôturée"].includes(status) ? "success" : status === "Soumise" ? "neutral" : "progress";
  return <span className={`status ${tone}`}><i />{statusShort[status]}</span>;
}

function AdminDashboard({ requests, onSelect, onViewAll }: { requests: VfdRequest[]; onSelect: (item: VfdRequest) => void; onViewAll: () => void }) {
  const totalUnits = requests.reduce((sum, item) => sum + item.quantity, 0);
  const totalPower = requests.reduce((sum, item) => sum + item.motorPowerKw * item.quantity, 0);
  const urgent = requests.filter((item) => ["Haute", "Critique"].includes(item.criticality)).length;
  const pipeline = [
    ["À vérifier", requests.filter((item) => ["Soumise", "En vérification"].includes(item.status)).length, "#d99126"],
    ["À qualifier", requests.filter((item) => ["Complément requis", "Qualification technique"].includes(item.status)).length, "#348b7a"],
    ["Proposées", requests.filter((item) => item.status === "Solution proposée").length, "#6483b8"],
    ["Validées +", requests.filter((item) => ["Validée", "Offre préparée", "Commande confirmée", "Clôturée"].includes(item.status)).length, "#1a6a59"],
  ] as const;
  return (
    <>
      <SectionTitle eyebrow="CENTRE DE PILOTAGE" title="Consolidation Jorf Lasfar" description="Une lecture opérationnelle des besoins VFD déclarés par l’ensemble des entités." action={<button className="outline-button">⇩ Rapport consolidé</button>} />
      <div className="metric-grid admin-metrics">
        <Metric label="VFD demandés" value={String(totalUnits)} trend={`${requests.length} demandes`} tone="green" icon="∑" />
        <Metric label="Puissance installée" value={`${formatNumber(totalPower, 1)} kW`} trend="Somme puissance × quantité" tone="blue" icon="ϟ" />
        <Metric label="Besoins prioritaires" value={String(urgent)} trend="Criticité haute ou critique" tone="orange" icon="!" />
        <Metric label="Commandes obtenues" value={String(requests.filter((item) => item.status === "Commande confirmée").length)} trend="Pipeline commercial" tone="violet" icon="✓" />
      </div>
      <div className="dashboard-grid admin-grid">
        <section className="card span-2 pipeline-card">
          <div className="card-head"><div><h2>Pipeline de qualification</h2><p>Répartition des demandes selon l’étape en cours</p></div><button className="link-button" onClick={onViewAll}>Ouvrir la file →</button></div>
          <div className="pipeline-bars">{pipeline.map(([label, value, color]) => (
            <div key={label}><div><span>{label}</span><strong>{value}</strong></div><div className="bar"><i style={{ width: `${Math.max(8, value * 24)}%`, background: color }} /></div></div>
          ))}</div>
          <div className="pipeline-total"><span>Volume total qualifié</span><strong>{totalUnits} unités</strong><span className="delta">↗ 18% ce trimestre</span></div>
        </section>
        <section className="card voltage-card">
          <div className="card-head"><div><h2>Répartition tension</h2><p>Unités recensées</p></div></div>
          <VoltageDonut requests={requests} />
        </section>
      </div>
      <section className="card">
        <div className="card-head"><div><h2>Priorités de qualification</h2><p>Demandes nécessitant une action VARIATECH</p></div><button className="link-button" onClick={onViewAll}>Voir toutes →</button></div>
        <RequestTable rows={[...requests].sort((a, b) => (b.criticality === "Critique" ? 1 : 0) - (a.criticality === "Critique" ? 1 : 0)).slice(0, 4)} onSelect={onSelect} admin />
      </section>
    </>
  );
}

function VoltageDonut({ requests }: { requests: VfdRequest[] }) {
  const grouped = requests.reduce<Record<string, number>>((acc, item) => {
    const key = `${item.nominalVoltageV} V`;
    acc[key] = (acc[key] ?? 0) + item.quantity;
    return acc;
  }, {});
  const entries = Object.entries(grouped).sort((a, b) => b[1] - a[1]);
  const total = entries.reduce((sum, [, value]) => sum + value, 0);
  const first = entries[0]?.[1] ?? 0;
  const angle = total ? (first / total) * 360 : 0;
  return (
    <div className="donut-wrap">
      <div className="donut" style={{ background: `conic-gradient(#176558 0deg ${angle}deg, #d0a34c ${angle}deg 360deg)` }}><div><strong>{total}</strong><span>VFD</span></div></div>
      <div className="donut-legend">{entries.map(([label, value], index) => <div key={label}><i className={index === 0 ? "green-dot" : "gold-dot"} /><span>{label}</span><strong>{value}</strong></div>)}</div>
    </div>
  );
}

function ConsolidationView({ requests }: { requests: VfdRequest[] }) {
  const grouped = useMemo(() => {
    const map = new Map<string, { power: number; voltage: number; application: string; quantity: number; deadline: string }>();
    requests.forEach((item) => {
      const key = `${item.motorPowerKw}-${item.nominalVoltageV}-${item.application}`;
      const current = map.get(key);
      if (current) current.quantity += item.quantity;
      else map.set(key, { power: item.motorPowerKw, voltage: item.nominalVoltageV, application: item.application, quantity: item.quantity, deadline: item.desiredDate });
    });
    return [...map.values()].sort((a, b) => a.power - b.power);
  }, [requests]);
  const byEntity = useMemo(() => Object.entries(requests.reduce<Record<string, number>>((acc, item) => {
    acc[item.entity.replace("OCP — ", "")] = (acc[item.entity.replace("OCP — ", "")] ?? 0) + item.quantity;
    return acc;
  }, {})).sort((a, b) => b[1] - a[1]), [requests]);
  const maxEntity = Math.max(...byEntity.map(([, value]) => value), 1);
  return (
    <>
      <SectionTitle eyebrow="ANALYSE DES VOLUMES" title="Consolidation des besoins" description="Regroupez les puissances exactes saisies pour orienter les priorités industrielles et fournisseurs." action={<button className="primary">⇩ Exporter en Excel</button>} />
      <div className="consolidation-summary">
        <div><span>Puissances distinctes</span><strong>{new Set(requests.map((item) => item.motorPowerKw)).size}</strong><small>Aucun palier imposé</small></div>
        <div><span>Tensions recensées</span><strong>{new Set(requests.map((item) => item.nominalVoltageV)).size}</strong><small>Valeurs déclarées</small></div>
        <div><span>Applications couvertes</span><strong>{new Set(requests.map((item) => item.application)).size}</strong><small>Sur le périmètre actuel</small></div>
      </div>
      <div className="dashboard-grid">
        <section className="card span-2 table-card">
          <div className="card-head"><div><h2>Matrice consolidée</h2><p>Puissance, tension, usage et échéance réelle</p></div><span className="data-tag">Données à jour</span></div>
          <div className="table-scroll"><table className="consolidation-table"><thead><tr><th>Puissance saisie</th><th>Tension</th><th>Application</th><th>Quantité</th><th>Puissance cumulée</th><th>Échéance</th></tr></thead><tbody>{grouped.map((item) => <tr key={`${item.power}-${item.voltage}-${item.application}`}><td><strong>{formatNumber(item.power, 1)} kW</strong></td><td>{formatNumber(item.voltage)} V</td><td>{item.application}</td><td><b className="quantity-pill">{item.quantity}</b></td><td>{formatNumber(item.power * item.quantity, 1)} kW</td><td>{formatDate(item.deadline)}</td></tr>)}</tbody></table></div>
        </section>
        <section className="card entity-volume">
          <div className="card-head"><div><h2>Besoins par entité</h2><p>Volume d’unités déclaré</p></div></div>
          {byEntity.map(([entity, value]) => <div className="entity-bar" key={entity}><div><span>{entity}</span><strong>{value}</strong></div><div><i style={{ width: `${(value / maxEntity) * 100}%` }} /></div></div>)}
        </section>
      </div>
      <section className="insight-banner"><div className="insight-icon">◎</div><div><strong>Lecture industrielle</strong><p>Les références 690 V concentrent la majorité de la puissance cumulée. Les volumes consolidés permettent de prioriser qualification, stock critique et assemblage local.</p></div><button>Préparer une consultation →</button></section>
    </>
  );
}

function CatalogueView({ items, admin, onSelect }: { items: CatalogueItem[]; admin: boolean; onSelect: (item: CatalogueItem) => void }) {
  const [query, setQuery] = useState("");
  const filtered = items.filter((item) => `${item.name} ${item.reference} ${item.applications.join(" ")}`.toLowerCase().includes(query.toLowerCase()));
  return (
    <>
      <SectionTitle eyebrow={admin ? "RÉFÉRENTIEL PRODUIT" : "SOLUTIONS VARIATECH"} title={admin ? "Catalogue & équivalences" : "Catalogue VFD dynamique"} description={admin ? "Gérez les références VARIATECH et les données partenaires strictement internes." : "Explorez les solutions qualifiées. La puissance reste une caractéristique produit, jamais un choix imposé."} action={admin ? <button className="primary">＋ Ajouter une référence</button> : undefined} />
      <div className="catalogue-toolbar">
        <label className="search-field"><span>⌕</span><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Référence, gamme ou application…" /></label>
        <div className="filter-chips"><button className="active">Toutes</button><button>400 V</button><button>690 V</button><button>Disponible</button></div>
      </div>
      <div className="catalogue-grid">{filtered.map((item) => (
        <button type="button" className="product-card" key={item.id} onClick={() => onSelect(item)} aria-label={`Ouvrir la fiche ${item.reference}`}>
          <div className="product-visual"><span className="product-series">{item.name.includes("Compact") ? "C" : item.name.includes("Heavy") ? "H" : "P"}</span><div className="drive-unit"><b>VARIA</b><small>DRIVE</small><div>{item.voltageV}V</div><i /><i /><i /></div><StatusProduct status={item.status} /></div>
          <div className="product-body"><span className="product-ref">{item.reference}</span><h2>{item.name}</h2><div className="product-specs"><div><small>Puissance</small><strong>{formatNumber(item.powerKw, 1)} kW</strong></div><div><small>Tension</small><strong>{item.voltageV} V</strong></div><div><small>Courant</small><strong>{item.currentA} A</strong></div><div><small>Protection</small><strong>{item.ipRating}</strong></div></div><div className="tags">{item.protocols.slice(0, 2).map((protocol) => <span key={protocol}>{protocol}</span>)}</div><span className="product-link">Voir la fiche complète <span>→</span></span></div>
        </button>
      ))}</div>
      <div className="catalogue-note"><span>i</span><p><strong>Vous ne trouvez pas la puissance recherchée ?</strong> Créez votre demande avec les valeurs exactes de votre moteur. VARIATECH qualifiera la solution adaptée, même si elle n’est pas encore publiée au catalogue.</p></div>
    </>
  );
}

function StatusProduct({ status }: { status: CatalogueItem["status"] }) {
  const tone = status === "Disponible" ? "available" : status === "En qualification" ? "qualifying" : "on-demand";
  return <span className={`product-status ${tone}`}><i />{status}</span>;
}

function RequestWizard({ onClose, onSubmit }: { onClose: () => void; onSubmit: (request: NewVfdRequest) => Promise<void> }) {
  const [step, setStep] = useState(1);
  const [data, setData] = useState<NewVfdRequest>({ ...blankRequest });
  const [file, setFile] = useState<File | null>(null);
  const [extraFiles, setExtraFiles] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const steps = ["Besoin", "Moteur", "VFD", "Commande", "Installation"];

  function field<K extends keyof NewVfdRequest>(key: K, value: NewVfdRequest[K]) {
    setData((current) => ({ ...current, [key]: value }));
  }

  function numeric(key: keyof NewVfdRequest, value: string) {
    field(key, (value === "" ? 0 : Number(value)) as never);
  }

  function toggleOption(value: string) {
    field("options", data.options.includes(value) ? data.options.filter((item) => item !== value) : [...data.options, value]);
  }

  function validateCurrent() {
    if (step === 1 && (!data.entity || !data.requesterName || !data.email || !data.equipmentTag || !data.equipmentName)) return "Renseignez tous les champs obligatoires de l'identification.";
    if (step === 2 && (!(data.motorPowerKw > 0) || !(data.nominalVoltageV > 0) || !(data.nominalCurrentA > 0))) return "Puissance, tension et courant moteur doivent être supérieurs à zéro.";
    if (step === 2 && !file) return "Ajoutez la photo obligatoire de la plaque signalétique.";
    if (step === 3 && (!(data.supplyVoltageV > 0) || !(data.requiredCurrentA > 0))) return "Renseignez la tension d’alimentation et le courant requis.";
    if (step === 5 && (!data.desiredDate || !(data.quantity > 0))) return "Renseignez la quantité et la date souhaitée.";
    return "";
  }

  async function next() {
    const message = validateCurrent();
    if (message) return setError(message);
    setError("");
    setStep((current) => Math.min(5, current + 1));
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    const message = validateCurrent();
    if (message) return setError(message);
    setSubmitting(true);
    const files = file ? [file, ...extraFiles] : extraFiles;
    const attachments: string[] = [];
    for (const attachment of files) {
      let filename = attachment.name;
      try {
        const body = new FormData();
        body.append("file", attachment);
        const response = await fetch("/api/uploads", { method: "POST", body });
        if (response.ok) filename = (await response.json()).filename;
      } catch { /* The request can still be demonstrated locally. */ }
      attachments.push(filename);
    }
    await onSubmit({ ...data, attachments });
    setSubmitting(false);
  }

  return (
    <div className="modal-backdrop wizard-backdrop" role="dialog" aria-modal="true" aria-labelledby="wizard-title">
      <form className="wizard" onSubmit={submit}>
        <header className="wizard-head"><div><span className="eyebrow">NOUVEAU RECENSEMENT</span><h2 id="wizard-title">Demande de variateur de vitesse</h2><p>Les valeurs sont saisies librement selon votre installation.</p></div><button type="button" className="close-button" onClick={onClose} aria-label="Fermer">×</button></header>
        <div className="wizard-progress">{steps.map((label, index) => <button type="button" key={label} className={step === index + 1 ? "active" : step > index + 1 ? "done" : ""} onClick={() => index + 1 < step && setStep(index + 1)}><span>{step > index + 1 ? "✓" : index + 1}</span><b>{label}</b></button>)}</div>
        <div className="wizard-content">
          {step === 1 && <FormStep title="Identification du besoin" text="Localisez précisément l’équipement et son demandeur.">
            <div className="form-grid"><Field label="Site *"><input value={data.site} onChange={(e) => field("site", e.target.value)} /></Field><Field label="Entité *"><select value={data.entity} onChange={(e) => field("entity", e.target.value)}><option value="">Sélectionner l’entité</option><option>OCP — Laverie</option><option>OCP — Maroc Phosphore III-IV</option><option>OCP — EMAPHOS</option><option>OCP — Pakistan Maroc Phosphore</option><option>OCP — Infrastructure</option></select></Field><Field label="Atelier"><input value={data.workshop} onChange={(e) => field("workshop", e.target.value)} placeholder="Ex. Pompage eau de mer" /></Field><Field label="Unité"><input value={data.unit} onChange={(e) => field("unit", e.target.value)} placeholder="Ex. Station P-04" /></Field><Field label="Nom du demandeur *"><input value={data.requesterName} onChange={(e) => field("requesterName", e.target.value)} /></Field><Field label="Fonction"><input value={data.requesterRole} onChange={(e) => field("requesterRole", e.target.value)} /></Field><Field label="Email professionnel *"><input type="email" value={data.email} onChange={(e) => field("email", e.target.value)} /></Field><Field label="Téléphone"><input value={data.phone} onChange={(e) => field("phone", e.target.value)} /></Field><Field label="Tag équipement *"><input value={data.equipmentTag} onChange={(e) => field("equipmentTag", e.target.value)} placeholder="Ex. P-4102-A" /></Field><Field label="Désignation *"><input value={data.equipmentName} onChange={(e) => field("equipmentName", e.target.value)} /></Field><Field label="Application *"><select value={data.application} onChange={(e) => field("application", e.target.value)}>{["Pompe", "Ventilateur", "Convoyeur", "Compresseur", "Agitateur", "Scraper", "Autre"].map((item) => <option key={item}>{item}</option>)}</select></Field><Field label="Nature du besoin *"><select value={data.needType} onChange={(e) => field("needType", e.target.value)}>{["Nouveau VFD", "Remplacement d’un VFD existant", "Retrofit", "Remplacement pour obsolescence", "Stock de sécurité", "Amélioration énergétique", "Autre"].map((item) => <option key={item}>{item}</option>)}</select></Field></div>
          </FormStep>}
          {step === 2 && <FormStep title="Caractéristiques du moteur" text="Recopiez les valeurs exactes indiquées sur la plaque signalétique.">
            <div className="form-callout"><span>ϟ</span><p><strong>Aucun palier de puissance n’est imposé.</strong> Saisissez la valeur réelle, avec décimales si nécessaire.</p></div>
            <div className="form-grid three"><NumberField label="Puissance moteur *" unit="kW" value={data.motorPowerKw} onChange={(v) => numeric("motorPowerKw", v)} /><NumberField label="Tension nominale *" unit="V" value={data.nominalVoltageV} onChange={(v) => numeric("nominalVoltageV", v)} /><NumberField label="Courant nominal *" unit="A" value={data.nominalCurrentA} onChange={(v) => numeric("nominalCurrentA", v)} /><NumberField label="Fréquence" unit="Hz" value={data.frequencyHz} onChange={(v) => numeric("frequencyHz", v)} /><NumberField label="Vitesse nominale" unit="tr/min" value={data.speedRpm} onChange={(v) => numeric("speedRpm", v)} /><NumberField label="Nombre de moteurs" unit="moteur(s)" value={data.motorCount} onChange={(v) => numeric("motorCount", v)} /><Field label="Type de moteur"><select value={data.motorType} onChange={(e) => field("motorType", e.target.value)}><option>Asynchrone</option><option>Synchrone</option><option>Moteur à aimants permanents</option><option>Autre</option></select></Field></div>
            <label className={`upload-zone ${file ? "has-file" : ""}`}><input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" onChange={(e) => setFile(e.target.files?.[0] ?? null)} /><span>{file ? "✓" : "⇧"}</span><div><strong>{file ? file.name : "Photo de la plaque signalétique *"}</strong><small>{file ? `${formatNumber(file.size / 1024, 1)} Ko — prêt à envoyer` : "JPG, PNG, WEBP ou PDF · 10 Mo maximum"}</small></div><b>{file ? "Modifier" : "Choisir un fichier"}</b></label>
          </FormStep>}
          {step === 3 && <FormStep title="Spécifications électriques du VFD" text="Définissez précisément le réseau, les performances et les options de protection.">
            <div className="form-grid three"><NumberField label="Tension d’alimentation *" unit="V" value={data.supplyVoltageV} onChange={(v) => numeric("supplyVoltageV", v)} /><NumberField label="Tension de sortie" unit="V" value={data.outputVoltageV} onChange={(v) => numeric("outputVoltageV", v)} /><NumberField label="Courant requis *" unit="A" value={data.requiredCurrentA} onChange={(v) => numeric("requiredCurrentA", v)} /><NumberField label="Fréquence minimale" unit="Hz" value={data.minOutputFrequencyHz} onChange={(v) => numeric("minOutputFrequencyHz", v)} /><NumberField label="Fréquence maximale" unit="Hz" value={data.maxOutputFrequencyHz} onChange={(v) => numeric("maxOutputFrequencyHz", v)} /><NumberField label="Surcharge requise" unit="%" value={data.overloadPercent} onChange={(v) => numeric("overloadPercent", v)} /><Field label="Réseau"><input value={data.network} onChange={(e) => field("network", e.target.value)} placeholder="Ex. 690 V IT" /></Field><Field label="Régime de neutre"><input value={data.neutralSystem ?? ""} onChange={(e) => field("neutralSystem", e.target.value)} placeholder="Ex. IT, TN-S" /></Field><NumberField label="Longueur câble moteur" unit="m" value={data.motorCableLengthM ?? 0} onChange={(v) => numeric("motorCableLengthM", v)} /></div>
            <CheckboxGroup title="Équipements et filtres requis" values={["Transformateur", "Bypass", "Résistance de freinage", "Unité de freinage", "Réactance réseau", "Filtre CEM", "Filtre harmonique", "Filtre dV/dt", "Filtre sinus"]} selected={data.options} onToggle={toggleOption} />
          </FormStep>}
          {step === 4 && <FormStep title="Commande & communication" text="Précisez le mode de pilotage et l’intégration à l’automatisme existant.">
            <div className="form-grid"><Field label="Mode de commande"><select value={data.controlMode} onChange={(e) => field("controlMode", e.target.value)}><option>V/f</option><option>Vectoriel sans capteur</option><option>Vectoriel avec codeur</option></select></Field><Field label="Commande"><select value={data.commandLocation} onChange={(e) => field("commandLocation", e.target.value)}><option>Locale</option><option>Distante</option><option>Locale et distante</option></select></Field><Field label="Protocole"><select value={data.protocol} onChange={(e) => field("protocol", e.target.value)}>{["Modbus RTU", "Modbus TCP", "Profibus", "Profinet", "Ethernet/IP", "Autre"].map((item) => <option key={item}>{item}</option>)}</select></Field><Field label="DCS ou automate associé"><input value={data.dcsController ?? ""} onChange={(e) => field("dcsController", e.target.value)} placeholder="Ex. Siemens S7-1500 / PCS 7" /></Field></div>
            <CheckboxGroup title="Signaux et retours nécessaires" values={["Marche / arrêt", "Arrêt d’urgence", "Consigne 4–20 mA", "Consigne 0–10 V", "Retour vitesse", "Retour courant", "Entrées / sorties TOR", "Entrées / sorties analogiques", "Codeur"]} selected={data.options} onToggle={toggleOption} />
          </FormStep>}
          {step === 5 && <FormStep title="Installation & exploitation" text="Finalisez les contraintes de site, l’échéance et les services attendus.">
            <div className="form-grid three"><Field label="Type d’installation"><select value={data.installation} onChange={(e) => field("installation", e.target.value)}><option>Intérieure — armoire</option><option>Intérieure — coffret</option><option>Extérieure — armoire</option><option>Extérieure — coffret</option></select></Field><NumberField label="Température ambiante" unit="°C" value={data.ambientTemperatureC} onChange={(v) => numeric("ambientTemperatureC", v)} /><NumberField label="Altitude" unit="m" value={data.altitudeM} onChange={(v) => numeric("altitudeM", v)} /><NumberField label="Humidité ambiante" unit="%" value={data.ambientHumidityPercent ?? 0} onChange={(v) => numeric("ambientHumidityPercent", v)} /><Field label="Indice de protection"><input value={data.ipRating} onChange={(e) => field("ipRating", e.target.value)} placeholder="Ex. IP55" /></Field><Field label="Dimensions disponibles"><input value={data.availableDimensions ?? ""} onChange={(e) => field("availableDimensions", e.target.value)} placeholder="L × H × P en mm" /></Field><NumberField label="Quantité demandée *" unit="VFD" value={data.quantity} onChange={(v) => numeric("quantity", v)} /><Field label="Niveau de criticité"><select value={data.criticality} onChange={(e) => field("criticality", e.target.value as NewVfdRequest["criticality"])}><option>Faible</option><option>Moyenne</option><option>Haute</option><option>Critique</option></select></Field><Field label="Date souhaitée *"><input type="date" value={data.desiredDate} onChange={(e) => field("desiredDate", e.target.value)} /></Field><Field label="État de l’équipement"><select value={data.equipmentState ?? "En service"} onChange={(e) => field("equipmentState", e.target.value)}><option>En service</option><option>À l’arrêt</option></select></Field></div>
            <CheckboxGroup title="Contraintes et services associés" values={["Présence de poussière", "Environnement corrosif", "Refroidissement renforcé", "Arrêt possible pour installation", "Schémas électriques disponibles", "Mise en service", "Formation", "Pièces de rechange"]} selected={[...data.options, ...(data.shutdownPossible ? ["Arrêt possible pour installation"] : []), ...(data.electricalDiagrams ? ["Schémas électriques disponibles"] : []), ...(data.commissioning ? ["Mise en service"] : []), ...(data.training ? ["Formation"] : []), ...(data.spareParts ? ["Pièces de rechange"] : [])]} onToggle={(value) => value === "Arrêt possible pour installation" ? field("shutdownPossible", !data.shutdownPossible) : value === "Schémas électriques disponibles" ? field("electricalDiagrams", !data.electricalDiagrams) : value === "Mise en service" ? field("commissioning", !data.commissioning) : value === "Formation" ? field("training", !data.training) : value === "Pièces de rechange" ? field("spareParts", !data.spareParts) : toggleOption(value)} />
            <label className="upload-zone optional-upload"><input type="file" multiple accept="image/jpeg,image/png,image/webp,application/pdf" onChange={(e) => setExtraFiles(Array.from(e.target.files ?? []))} /><span>{extraFiles.length ? "✓" : "＋"}</span><div><strong>{extraFiles.length ? `${extraFiles.length} document(s) complémentaire(s)` : "Photos de l’installation et schémas"}</strong><small>Pièces jointes facultatives · JPG, PNG, WEBP ou PDF</small></div><b>{extraFiles.length ? "Modifier" : "Ajouter"}</b></label>
            <Field label="Commentaires complémentaires"><textarea value={data.comments} onChange={(e) => field("comments", e.target.value)} rows={3} placeholder="Contraintes d’arrêt, dimensions disponibles, régime de neutre, DCS associé…" /></Field>
          </FormStep>}
          {error && <div className="form-error">! {error}</div>}
        </div>
        <footer className="wizard-footer"><span>Étape {step} sur 5</span><div>{step > 1 && <button type="button" className="outline-button" onClick={() => { setError(""); setStep(step - 1); }}>← Précédent</button>}{step < 5 ? <button type="button" className="primary" onClick={next}>Continuer →</button> : <button type="submit" className="primary" disabled={submitting}>{submitting ? "Envoi en cours…" : "Soumettre la demande"}</button>}</div></footer>
      </form>
    </div>
  );
}

function FormStep({ title, text, children }: { title: string; text: string; children: React.ReactNode }) {
  return <section className="form-step"><div className="form-step-head"><h3>{title}</h3><p>{text}</p></div>{children}</section>;
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="field"><span>{label}</span>{children}</label>;
}

function NumberField({ label, unit, value, onChange }: { label: string; unit: string; value: number; onChange: (value: string) => void }) {
  return <Field label={label}><div className="number-input"><input type="number" min="0" step="any" value={value || ""} onChange={(e) => onChange(e.target.value)} inputMode="decimal" /><span>{unit}</span></div></Field>;
}

function CheckboxGroup({ title, values, selected, onToggle }: { title: string; values: string[]; selected: string[]; onToggle: (value: string) => void }) {
  return <div className="checkbox-group"><span>{title}</span><div>{values.map((value) => <label key={value}><input type="checkbox" checked={selected.includes(value)} onChange={() => onToggle(value)} /><i>✓</i>{value}</label>)}</div></div>;
}

function RequestPanel({ item, admin, catalogue, onClose, onUpdate }: { item: VfdRequest; admin: boolean; catalogue: CatalogueItem[]; onClose: () => void; onUpdate: (item: VfdRequest, status: RequestStatus, assignedProduct?: string) => void }) {
  const [tab, setTab] = useState<"technical" | "documents" | "history">("technical");
  return (
    <div className="modal-backdrop panel-backdrop" role="dialog" aria-modal="true">
      <aside className="detail-panel">
        <header><div><span className="eyebrow">{admin ? "DOSSIER TECHNIQUE" : "MA DEMANDE"}</span><h2>{item.reference}</h2><p>{item.equipmentTag} · {item.equipmentName}</p></div><button className="close-button" onClick={onClose} aria-label="Fermer">×</button></header>
        <div className="detail-summary"><StatusBadge status={item.status} /><span className={`criticality ${item.criticality.toLowerCase()}`}>{item.criticality}</span><small>Mis à jour le {formatDate(item.updatedAt)}</small></div>
        {admin && <div className="admin-actions"><label><span>Étape du workflow</span><select value={item.status} onChange={(e) => onUpdate(item, e.target.value as RequestStatus)}>{REQUEST_STATUSES.map((status) => <option key={status}>{status}</option>)}</select></label><label><span>Solution VARIATECH</span><select value={item.assignedProduct ?? ""} onChange={(e) => onUpdate(item, "Solution proposée", e.target.value)}><option value="">À qualifier</option>{catalogue.map((product) => <option key={product.reference}>{product.reference}</option>)}</select></label></div>}
        <div className="detail-tabs"><button className={tab === "technical" ? "active" : ""} onClick={() => setTab("technical")}>Spécifications</button><button className={tab === "documents" ? "active" : ""} onClick={() => setTab("documents")}>Documents <span>{item.attachments.length}</span></button><button className={tab === "history" ? "active" : ""} onClick={() => setTab("history")}>Historique</button></div>
        <div className="detail-content">
          {tab === "technical" && <>
            <DetailSection title="Identification"><Detail label="Entité" value={item.entity} /><Detail label="Atelier / unité" value={`${item.workshop} · ${item.unit}`} /><Detail label="Demandeur" value={`${item.requesterName} — ${item.requesterRole}`} /><Detail label="Nature" value={item.needType} /></DetailSection>
            <DetailSection title="Moteur"><Detail label="Puissance exacte" value={`${formatNumber(item.motorPowerKw, 2)} kW`} accent /><Detail label="Tension / courant" value={`${item.nominalVoltageV} V · ${item.nominalCurrentA} A`} /><Detail label="Fréquence / vitesse" value={`${item.frequencyHz} Hz · ${item.speedRpm} tr/min`} /><Detail label="Type" value={item.motorType} /></DetailSection>
            <DetailSection title="VFD & commande"><Detail label="Alimentation" value={`${item.supplyVoltageV} V`} /><Detail label="Courant requis" value={`${item.requiredCurrentA} A`} /><Detail label="Plage fréquence" value={`${item.minOutputFrequencyHz}–${item.maxOutputFrequencyHz} Hz`} /><Detail label="Commande" value={item.controlMode} /><Detail label="Communication" value={item.protocol} /><Detail label="Options" value={item.options.join(" · ") || "Aucune"} wide /></DetailSection>
            <DetailSection title="Installation"><Detail label="Configuration" value={item.installation} /><Detail label="Ambiance" value={`${item.ambientTemperatureC} °C · ${item.altitudeM} m`} /><Detail label="Protection" value={item.ipRating} /><Detail label="Volume" value={`${item.quantity} VFD`} accent /></DetailSection>
            {admin && <section className="partner-box"><div className="partner-title"><span>CONFIDENTIEL</span><h3>Données partenaire industriel</h3></div><div className="partner-grid"><Detail label="Référence partenaire" value={item.partnerReference ?? "À définir"} /><Detail label="Modèle équivalent" value={item.partnerModel ?? "À définir"} /><Detail label="Coût d’achat indicatif" value={item.purchaseCost ? `${formatNumber(item.purchaseCost)} MAD` : "À consulter"} /><Detail label="Délai fournisseur" value={item.supplierLeadTime ?? "À consulter"} /><Detail label="Niveau d’intégration" value={item.integrationLevel ?? "À définir"} /><Detail label="Pièces de rechange" value={item.spareAvailability ?? "À confirmer"} /></div></section>}
          </>}
          {tab === "documents" && <div className="document-list">{item.attachments.map((file) => <div key={file}><span>{file.endsWith(".pdf") ? "PDF" : "IMG"}</span><div><strong>{file}</strong><small>Document transmis avec la demande</small></div><button>↓</button></div>)}<button className="upload-more">＋ Ajouter un document</button></div>}
          {tab === "history" && <div className="history-list">{[["Demande mise à jour", item.updatedAt], ["Spécifications transmises", item.createdAt], ["Demande créée", item.createdAt]].map(([label, date], index) => <div key={`${label}-${index}`}><i /><span><strong>{label}</strong><small>{formatDate(date)}</small></span></div>)}</div>}
        </div>
        <footer>{admin ? <><button className="outline-button">Demander un complément</button><button className="primary" onClick={() => onUpdate(item, "Validée")}>Valider les spécifications</button></> : <><button className="outline-button">Télécharger la fiche</button><button className="primary">Contacter VARIATECH</button></>}</footer>
      </aside>
    </div>
  );
}

function DetailSection({ title, children }: { title: string; children: React.ReactNode }) {
  return <section className="detail-section"><h3>{title}</h3><div>{children}</div></section>;
}

function Detail({ label, value, accent = false, wide = false }: { label: string; value: string; accent?: boolean; wide?: boolean }) {
  return <div className={`detail-item ${wide ? "wide" : ""}`}><span>{label}</span><strong className={accent ? "accent" : ""}>{value}</strong></div>;
}

function ProductPanel({ item, admin, onClose }: { item: CatalogueItem; admin: boolean; onClose: () => void }) {
  return <div className="modal-backdrop panel-backdrop" role="dialog" aria-modal="true"><aside className="detail-panel product-panel"><header><div><span className="eyebrow">FICHE PRODUIT</span><h2>{item.reference}</h2><p>{item.name}</p></div><button className="close-button" onClick={onClose}>×</button></header><div className="product-panel-hero"><div className="drive-unit large"><b>VARIA</b><small>DRIVE</small><div>{item.voltageV}V</div><i /><i /><i /></div><div><StatusProduct status={item.status} /><h3>{item.powerKw} kW · {item.currentA} A</h3><p>Solution industrielle configurée pour les applications {item.applications.join(", ").toLowerCase()}.</p></div></div><div className="detail-content"><DetailSection title="Caractéristiques nominales"><Detail label="Puissance" value={`${item.powerKw} kW`} accent /><Detail label="Tension" value={`${item.voltageV} V`} /><Detail label="Courant" value={`${item.currentA} A`} /><Detail label="Surcharge" value={`${item.overloadPercent}%`} /><Detail label="Protection" value={item.ipRating} /><Detail label="Protocoles" value={item.protocols.join(" · ")} /></DetailSection><DetailSection title="Options disponibles">{item.options.map((option) => <span className="option-line" key={option}>✓ {option}</span>)}</DetailSection><div className="document-buttons"><button>↓ Fiche technique</button><button>↓ Manuel utilisateur</button><button>↓ Guide d’installation</button></div>{admin && <section className="partner-box"><div className="partner-title"><span>CONFIDENTIEL</span><h3>Équivalence partenaire</h3></div><div className="partner-grid"><Detail label="Référence partenaire" value={item.partnerReference ?? "—"} /><Detail label="Modèle" value={item.partnerModel ?? "—"} /><Detail label="Coût achat" value={item.purchaseCost ? `${formatNumber(item.purchaseCost)} MAD` : "—"} /><Detail label="Délai" value={item.supplierLeadTime ?? "—"} /><Detail label="Garantie" value={item.warranty ?? "—"} /><Detail label="Intégration" value={item.integrationLevel ?? "—"} /></div></section>}</div><footer><button className="outline-button" onClick={onClose}>Fermer</button>{admin ? <button className="primary">Modifier la référence</button> : <button className="primary">Créer un besoin associé</button>}</footer></aside></div>;
}

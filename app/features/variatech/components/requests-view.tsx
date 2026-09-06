"use client";

import { useMemo, useState } from "react";
import type { VfdRequest } from "../../../../lib/types";
import { REQUEST_STATUSES } from "../../../../lib/types";
import { SectionTitle } from "./app-shell";
import { ExportActions, RequestTable } from "./request-table";

const PAGE_SIZE = 8;

function pageItems(count: number, current: number) {
  if (count <= 7) return Array.from({ length: count }, (_, index) => index + 1);
  const items: Array<number | "ellipsis"> = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(count - 1, current + 1);
  if (start > 2) items.push("ellipsis");
  for (let page = start; page <= end; page += 1) items.push(page);
  if (end < count - 1) items.push("ellipsis");
  items.push(count);
  return items;
}

function Pager({
  page,
  pageCount,
  total,
  pageSize,
  onPage,
}: {
  page: number;
  pageCount: number;
  total: number;
  pageSize: number;
  onPage: (page: number) => void;
}) {
  if (!total) return null;
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  const items = pageItems(pageCount, page);

  return (
    <nav className="pager" aria-label="Pagination des demandes">
      <p>
        {from}–{to} sur {total} demande{total > 1 ? "s" : ""}
      </p>
      {pageCount > 1 && (
        <div>
          <button type="button" disabled={page === 1} onClick={() => onPage(page - 1)} aria-label="Page précédente">
            ‹
          </button>
          {items.map((item, index) =>
            item === "ellipsis" ? (
              <span key={`e-${index}`}>…</span>
            ) : (
              <button
                key={item}
                type="button"
                className={item === page ? "active" : ""}
                aria-current={item === page ? "page" : undefined}
                onClick={() => onPage(item)}
              >
                {item}
              </button>
            ),
          )}
          <button type="button" disabled={page === pageCount} onClick={() => onPage(page + 1)} aria-label="Page suivante">
            ›
          </button>
        </div>
      )}
    </nav>
  );
}

export function RequestsView({ requests, admin, onSelect }: {
  requests: VfdRequest[];
  admin: boolean;
  onSelect: (item: VfdRequest) => void;
}) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("Tous les statuts");
  const [voltage, setVoltage] = useState("Toutes les tensions");
  const [page, setPage] = useState(1);
  const voltages = useMemo(() => [...new Set(requests.map((item) => item.nominalVoltageV))].sort((a, b) => a - b), [requests]);
  const statusOptions = admin
    ? REQUEST_STATUSES.filter((item) => !["Brouillon", "Soumise", "Solution proposée"].includes(item))
    : REQUEST_STATUSES;
  const filtered = requests.filter((item) => {
    const matchesQuery = `${item.reference} ${item.equipmentTag} ${item.entity} ${item.application}`.toLowerCase().includes(query.toLowerCase());
    const matchesStatus = status === "Tous les statuts" || item.status === status;
    const matchesVoltage = voltage === "Toutes les tensions" || item.nominalVoltageV === Number(voltage);
    return matchesQuery && matchesStatus && matchesVoltage;
  });
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const paged = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  function resetPage() {
    setPage(1);
  }

  return (
    <>
      <SectionTitle
        eyebrow={admin ? "QUALIFICATION TECHNIQUE" : "RECENSEMENT VFD"}
        title={admin ? "Demandes à analyser" : "Mes demandes"}
        description={admin
          ? "Vérifiez les spécifications et faites avancer chaque demande dans son traitement."
          : "Consultez, filtrez et suivez l’avancement de chaque besoin transmis."}
        action={<ExportActions requests={filtered} baseName={admin ? "qualification-vfd" : "mes-demandes-vfd"} title={admin ? "Demandes à qualifier" : "Mes demandes VFD"} zip={admin} />}
      />
      <section className="card table-card">
        <div className="filters">
          <label className="search-field"><span>⌕</span><input value={query} onChange={(e) => { setQuery(e.target.value); resetPage(); }} placeholder="Rechercher une référence, un tag, une entité…" /></label>
          <select value={status} onChange={(e) => { setStatus(e.target.value); resetPage(); }}><option>Tous les statuts</option>{statusOptions.map((item) => <option key={item}>{item}</option>)}</select>
          <select value={voltage} onChange={(event) => { setVoltage(event.target.value); resetPage(); }}><option>Toutes les tensions</option>{voltages.map((value) => <option key={value} value={value}>{value} V</option>)}</select>
          <span className="result-count">{filtered.length} demande{filtered.length > 1 ? "s" : ""}</span>
        </div>
        <RequestTable rows={paged} onSelect={onSelect} admin={admin} />
        <Pager
          page={currentPage}
          pageCount={pageCount}
          total={filtered.length}
          pageSize={PAGE_SIZE}
          onPage={setPage}
        />
      </section>
    </>
  );
}

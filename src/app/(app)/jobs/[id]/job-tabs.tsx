"use client";
import { useState, useTransition } from "react";
import { RefreshCw } from "lucide-react";
import { refreshJobDetail } from "@/lib/actions-admin";
import type { JobDetail, Tab } from "@/lib/psa/detail";

const ORDER = [
  "info", "dates", "site", "relationships", "notes", "timeline", "attachments",
  "schedule", "materials", "financials", "equipment", "workorders", "custom",
];

function count(t: Tab) {
  return t.kind === "table" ? t.rows.length : t.kind === "fields" ? t.fields.length : 0;
}

function Body({ t }: { t: Tab }) {
  if (t.kind === "fields")
    return t.fields.length ? (
      <dl className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {t.fields.map((f, i) => (
          <div key={i} className="rounded-xl border border-line bg-white/[.03] p-3">
            <dt className="text-xs uppercase tracking-wider text-muted">{f.label}</dt>
            <dd className="mt-1 break-words text-sm">{f.value}</dd>
          </div>
        ))}
      </dl>
    ) : (
      <Empty />
    );
  if (t.kind === "table")
    return t.rows.length ? (
      <div className="overflow-x-auto rounded-xl border border-line">
        <table className="w-full text-sm">
          <thead className="bg-white/[.04] text-left text-xs uppercase tracking-wider text-muted">
            <tr>{t.columns.map((c, i) => <th key={i} className="px-3 py-2 font-medium">{c}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {t.rows.map((r, i) => (
              <tr key={i} className="hover:bg-white/[.03]">
                {r.map((c, j) => <td key={j} className="px-3 py-2 align-top">{c}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    ) : (
      <Empty />
    );
  return <p className="whitespace-pre-wrap text-sm text-muted">{t.text || "Nothing here."}</p>;
}
const Empty = () => <p className="py-8 text-center text-sm text-muted">Nothing recorded on this tab.</p>;

export default function JobTabs({ jobId, detail, canFetch }: { jobId: string; detail: JobDetail | null; canFetch: boolean }) {
  const [pending, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);
  const keys = detail ? ORDER.filter((k) => detail.tabs[k]) : [];
  const [active, setActive] = useState(keys[0] ?? "info");
  const refresh = () =>
    start(async () => {
      const r = await refreshJobDetail(jobId);
      setErr(r.error);
    });

  return (
    <div className="card p-5">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs text-muted">
          {detail ? `PSA details fetched ${new Date(detail.fetchedAt).toLocaleString()}` : "PSA details not fetched yet"}
        </div>
        {canFetch && (
          <button onClick={refresh} disabled={pending} className="btn-ghost inline-flex items-center gap-2">
            <RefreshCw size={14} className={pending ? "animate-spin" : ""} />
            {pending ? "Fetching all tabs…" : detail ? "Refresh from PSA" : "Fetch from PSA"}
          </button>
        )}
      </div>
      {err && <div className="mb-4 rounded-xl border border-red-400/30 bg-red-400/10 p-3 text-sm text-red-300">{err}</div>}
      {detail ? (
        <>
          <div className="mb-5 flex flex-wrap gap-2">
            {keys.map((k) => (
              <button key={k} onClick={() => setActive(k)} className={`chip ${active === k ? "chip-on" : ""}`}>
                {detail.tabs[k].title}
                {count(detail.tabs[k]) > 0 && <span className="ml-1.5 font-mono opacity-60">{count(detail.tabs[k])}</span>}
              </button>
            ))}
          </div>
          <Body t={detail.tabs[active] ?? detail.tabs[keys[0]]} />
        </>
      ) : (
        <p className="py-8 text-center text-sm text-muted">
          Click “Fetch from PSA” to load every tab of this job (info, dates, site, relationships, notes, timeline,
          attachments, schedule, materials, financials, equipment, work orders, custom fields).
        </p>
      )}
    </div>
  );
}

import Link from "next/link";
import { Briefcase, CircleCheck, Activity, RefreshCw } from "lucide-react";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import PageHeader from "@/components/page-header";
import { Sparkline, Donut, Bars } from "@/components/charts";

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const user = await requireUser();
  const { denied } = await searchParams;
  const since = new Date();
  since.setMonth(since.getMonth() - 11, 1);
  since.setHours(0, 0, 0, 0);

  const [total, byStatus, recentDates, cities, recent, lastSync] = await Promise.all([
    db.job.count(),
    db.job.groupBy({ by: ["status"], _count: true }),
    db.job.findMany({ where: { createdPsa: { gte: since } }, select: { createdPsa: true, status: true } }),
    db.job.groupBy({ by: ["city"], _count: true, orderBy: { _count: { city: "desc" } }, take: 6, where: { city: { notIn: ["NA", ""] } } }),
    db.job.findMany({ orderBy: { createdPsa: "desc" }, take: 6 }),
    db.syncRun.findFirst({ where: { status: "ok" }, orderBy: { startedAt: "desc" } }),
  ]);

  const months: number[] = Array(12).fill(0);
  const openMonths: number[] = Array(12).fill(0);
  for (const j of recentDates) {
    if (!j.createdPsa) continue;
    const idx = (j.createdPsa.getFullYear() - since.getFullYear()) * 12 + j.createdPsa.getMonth() - since.getMonth();
    if (idx >= 0 && idx < 12) {
      months[idx]++;
      if (j.status === "Open") openMonths[idx]++;
    }
  }
  const count = (s: string) => byStatus.find((x) => x.status === s)?._count ?? 0;
  const open = count("Open");
  const closed = count("Closed");
  const other = total - open - closed;
  const thisMonth = months[11];

  const kpis = [
    { label: "Total jobs", value: total, icon: Briefcase, data: months, color: "#7c6cff" },
    { label: "Open now", value: open, icon: Activity, data: openMonths, color: "#22d3ee" },
    { label: "Closed", value: closed, icon: CircleCheck, data: months.map((m, i) => m - openMonths[i]), color: "#34d399" },
    { label: "New this month", value: thisMonth, icon: RefreshCw, data: months, color: "#f472b6" },
  ];

  return (
    <>
      <PageHeader title={`Hello, ${user.name.split(" ")[0]}`} sub="Live overview of your operations">
        <span className="chip">
          <RefreshCw size={12} />
          {lastSync ? `Synced ${lastSync.startedAt.toLocaleString()}` : "Never synced"}
        </span>
      </PageHeader>
      {denied && (
        <p className="mb-4 rounded-xl bg-amber-500/10 px-4 py-3 text-sm text-amber-300">You do not have access to that module.</p>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((k, i) => (
          <div key={k.label} className="card glow fade-up p-5" style={{ animationDelay: `${i * 70}ms` }}>
            <div className="flex items-center justify-between text-sm text-muted">
              {k.label}
              <k.icon size={16} style={{ color: k.color }} />
            </div>
            <div className="mt-3 flex items-end justify-between">
              <div className="text-4xl font-semibold tracking-tight">{k.value.toLocaleString()}</div>
              <Sparkline data={k.data} color={k.color} />
            </div>
          </div>
        ))}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <div className="card fade-up p-6">
          <h2 className="mb-5 text-sm font-medium text-muted">Jobs by status</h2>
          <Donut
            center={String(total)}
            parts={[
              { label: "Open", value: open, color: "#22d3ee" },
              { label: "Closed", value: closed, color: "#7c6cff" },
              { label: "Other", value: other, color: "#f472b6" },
            ]}
          />
        </div>
        <div className="card fade-up p-6">
          <h2 className="mb-5 text-sm font-medium text-muted">Top cities</h2>
          {cities.length ? (
            <Bars rows={cities.map((c) => ({ label: c.city ?? "-", value: c._count }))} />
          ) : (
            <p className="text-sm text-muted">No data yet.</p>
          )}
        </div>
        <div className="card fade-up p-6">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-sm font-medium text-muted">Recent jobs</h2>
            <Link href="/jobs" className="text-xs text-cyan hover:underline">View all</Link>
          </div>
          <ul className="space-y-4">
            {recent.map((j) => (
              <li key={j.id} className="flex items-center gap-3">
                <span className={`h-2 w-2 rounded-full ${j.status === "Open" ? "bg-cyan shadow-[0_0_10px_#22d3ee]" : "bg-slate-600"}`} />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium">{j.name}</div>
                  <div className="truncate font-mono text-xs text-muted">{j.number}</div>
                </div>
                <span className="text-xs text-muted">{j.createdPsa?.toLocaleDateString()}</span>
              </li>
            ))}
            {recent.length === 0 && <li className="text-sm text-muted">No jobs yet. Run a PSA sync.</li>}
          </ul>
        </div>
      </div>
    </>
  );
}

import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import PageHeader from "@/components/page-header";

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const user = await requireUser();
  const { denied } = await searchParams;
  const [jobs, open, records, lastSync] = await Promise.all([
    db.job.count(),
    db.job.count({ where: { status: "Open" } }),
    db.psaRecord.count(),
    db.syncRun.findFirst({ orderBy: { startedAt: "desc" } }),
  ]);
  const stats = [
    { label: "Jobs (all)", value: jobs },
    { label: "Open jobs", value: open },
    { label: "Other PSA records", value: records },
    { label: "Last sync", value: lastSync ? lastSync.startedAt.toLocaleString() : "never" },
  ];
  return (
    <>
      <PageHeader title={`Hello, ${user.name.split(" ")[0]}`} sub="Here is where things stand." />
      {denied && (
        <p className="mb-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
          You do not have access to that module.
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="card p-5">
            <div className="text-sm text-muted">{s.label}</div>
            <div className="mt-2 text-2xl font-semibold">{s.value}</div>
          </div>
        ))}
      </div>
    </>
  );
}

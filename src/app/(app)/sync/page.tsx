import { db } from "@/lib/db";
import { requirePermission, can } from "@/lib/auth";
import { runSync } from "@/lib/actions-admin";
import PageHeader from "@/components/page-header";

export default async function Sync() {
  const user = await requirePermission("sync", "view");
  const runs = await db.syncRun.findMany({ orderBy: { startedAt: "desc" }, take: 20 });
  return (
    <>
      <PageHeader title="PSA Sync" sub="Pull data from steamatic.psarcweb.com into GodEye">
        {can(user, "sync", "manage") && (
          <form action={runSync}>
            <button className="btn">Sync jobs now</button>
          </form>
        )}
      </PageHeader>
      <div className="card overflow-x-auto">
        <table className="w-full">
          <thead className="border-b border-line bg-white/[.03]">
            <tr>
              {["Entity", "Status", "Rows", "Started", "Message"].map((h) => (
                <th key={h} className="th">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {runs.map((r) => (
              <tr key={r.id}>
                <td className="td font-medium">{r.entity}</td>
                <td className="td">{r.status}</td>
                <td className="td">{r.fetched}</td>
                <td className="td">{r.startedAt.toLocaleString()}</td>
                <td className="td text-red-400">{r.message}</td>
              </tr>
            ))}
            {runs.length === 0 && (
              <tr>
                <td colSpan={5} className="td py-10 text-center text-muted">No syncs yet.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}

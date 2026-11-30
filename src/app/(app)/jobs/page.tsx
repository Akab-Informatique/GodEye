import Link from "next/link";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/auth";
import PageHeader from "@/components/page-header";

const PAGE = 25;

export default async function Jobs({ searchParams }: { searchParams: Promise<{ q?: string; s?: string; p?: string }> }) {
  await requirePermission("jobs", "view");
  const { q = "", s = "", p = "1" } = await searchParams;
  const page = Math.max(1, Number(p) || 1);
  const where = {
    ...(s ? { status: s } : {}),
    ...(q
      ? {
          OR: [
            { number: { contains: q, mode: "insensitive" as const } },
            { name: { contains: q, mode: "insensitive" as const } },
            { customer: { contains: q, mode: "insensitive" as const } },
            { claimNumber: { contains: q, mode: "insensitive" as const } },
            { address: { contains: q, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };
  const [rows, total, statuses] = await Promise.all([
    db.job.findMany({ where, orderBy: { createdPsa: "desc" }, skip: (page - 1) * PAGE, take: PAGE }),
    db.job.count({ where }),
    db.job.findMany({ distinct: ["status"], select: { status: true } }),
  ]);
  const pages = Math.max(1, Math.ceil(total / PAGE));
  const link = (n: number) => `/jobs?${new URLSearchParams({ q, s, p: String(n) })}`;
  return (
    <>
      <PageHeader title="Jobs" sub={`${total} jobs mirrored from PSA`}>
        <form className="flex gap-2">
          <input name="q" defaultValue={q} placeholder="Search number, name, claim..." className="input w-64" />
          <select name="s" defaultValue={s} className="input w-36">
            <option value="">All statuses</option>
            {statuses.map((x) => (
              <option key={x.status}>{x.status}</option>
            ))}
          </select>
          <button className="btn">Filter</button>
        </form>
      </PageHeader>
      <div className="card overflow-x-auto">
        <table className="w-full">
          <thead className="border-b border-line bg-slate-50/60">
            <tr>
              {["Number", "Name", "Customer", "Claim #", "City", "Manager", "Created", "Status"].map((h) => (
                <th key={h} className="th">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((j) => (
              <tr key={j.id} className="hover:bg-slate-50/60">
                <td className="td font-medium">{j.number}</td>
                <td className="td">{j.name}</td>
                <td className="td">{j.customer}</td>
                <td className="td">{j.claimNumber}</td>
                <td className="td">{j.city}</td>
                <td className="td">{j.manager}</td>
                <td className="td">{j.createdPsa?.toLocaleDateString()}</td>
                <td className="td">
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                      j.status === "Open" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {j.status}
                  </span>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={8} className="td py-10 text-center text-muted">
                  No jobs yet. Run a PSA sync.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="mt-4 flex items-center justify-between text-sm text-muted">
        <span>Page {page} of {pages}</span>
        <div className="flex gap-2">
          {page > 1 && <Link className="btn-ghost" href={link(page - 1)}>Previous</Link>}
          {page < pages && <Link className="btn-ghost" href={link(page + 1)}>Next</Link>}
        </div>
      </div>
    </>
  );
}

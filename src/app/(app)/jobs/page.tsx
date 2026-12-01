import Link from "next/link";
import { MapPin, User, Search, ChevronRight } from "lucide-react";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/auth";
import PageHeader from "@/components/page-header";

const PAGE = 20;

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
    db.job.groupBy({ by: ["status"], _count: true }),
  ]);
  const pages = Math.max(1, Math.ceil(total / PAGE));
  const link = (n: number, st = s) => `/jobs?${new URLSearchParams({ q, s: st, p: String(n) })}`;
  const pill = (st: string) =>
    st === "Open"
      ? "bg-cyan/10 text-cyan ring-cyan/30"
      : st === "Closed"
        ? "bg-violet-400/10 text-violet-300 ring-violet-400/30"
        : "bg-pink-400/10 text-pink-300 ring-pink-400/30";

  return (
    <>
      <PageHeader title="Jobs" sub={`${total.toLocaleString()} jobs mirrored from PSA`}>
        <form className="relative">
          <Search size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
          <input type="hidden" name="s" value={s} />
          <input name="q" defaultValue={q} placeholder="Search number, name, claim, address..." className="input w-80 !pl-10" />
        </form>
      </PageHeader>

      <div className="mb-5 flex flex-wrap gap-2">
        <Link href={link(1, "")} className={`chip ${!s ? "chip-on" : ""}`}>All</Link>
        {statuses.map((x) => (
          <Link key={x.status} href={link(1, x.status)} className={`chip ${s === x.status ? "chip-on" : ""}`}>
            {x.status} <span className="font-mono opacity-60">{x._count}</span>
          </Link>
        ))}
      </div>

      <div className="space-y-2">
        {rows.map((j, i) => (
          <Link
            href={`/jobs/${j.id}`}
            key={j.id}
            className="card fade-up group grid grid-cols-[1fr_auto] items-center gap-4 px-5 py-4 transition hover:border-brand/40 hover:bg-white/[.07] md:grid-cols-[1.1fr_1.4fr_1fr_auto_auto]"
            style={{ animationDelay: `${Math.min(i, 10) * 30}ms` }}
          >
            <div>
              <div className="font-mono text-xs text-cyan">{j.number}</div>
              <div className="mt-0.5 font-medium">{j.name}</div>
            </div>
            <div className="hidden min-w-0 space-y-1 text-sm text-muted md:block">
              <div className="flex items-center gap-2 truncate">
                <User size={13} /> {j.customer || "-"}
              </div>
              <div className="flex items-center gap-2 truncate">
                <MapPin size={13} /> {[j.address, j.city].filter((x) => x && x !== "NA").join(", ") || "-"}
              </div>
            </div>
            <div className="hidden text-sm text-muted md:block">
              <div className="font-mono text-xs">{j.claimNumber || "no claim #"}</div>
              <div className="text-xs">{j.createdPsa?.toLocaleDateString()}</div>
            </div>
            <span className={`justify-self-end rounded-full px-3 py-1 text-xs font-medium ring-1 ${pill(j.status)}`}>{j.status}</span>
            <ChevronRight size={16} className="hidden text-muted transition group-hover:translate-x-1 group-hover:text-ink md:block" />
          </Link>
        ))}
        {rows.length === 0 && (
          <div className="card p-12 text-center text-sm text-muted">No jobs found. Run a PSA sync.</div>
        )}
      </div>

      <div className="mt-6 flex items-center justify-between text-sm text-muted">
        <span className="font-mono">
          Page {page} / {pages}
        </span>
        <div className="flex gap-2">
          {page > 1 && <Link className="btn-ghost" href={link(page - 1)}>Previous</Link>}
          {page < pages && <Link className="btn-ghost" href={link(page + 1)}>Next</Link>}
        </div>
      </div>
    </>
  );
}

import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink, MapPin, User, Hash, CalendarDays, UserCog, RefreshCw } from "lucide-react";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/auth";
import type { JobDetail } from "@/lib/psa/detail";
import JobTabs from "./job-tabs";

export default async function JobDetail({ params }: { params: Promise<{ id: string }> }) {
  await requirePermission("jobs", "view");
  const { id } = await params;
  const job = await db.job.findUnique({ where: { id } });
  if (!job) notFound();

  const base = (process.env.PSA_BASE_URL ?? "https://steamatic.psarcweb.com/PSAWeb").replace(/\/$/, "");
  const address = [job.address, job.city, job.state].filter((x) => x && x !== "NA").join(", ");
  const pill =
    job.status === "Open"
      ? "bg-cyan/10 text-cyan ring-cyan/30"
      : job.status === "Closed"
        ? "bg-violet-400/10 text-violet-300 ring-violet-400/30"
        : "bg-pink-400/10 text-pink-300 ring-pink-400/30";
  const facts = [
    { icon: User, label: "Customer", value: job.customer },
    { icon: Hash, label: "Claim #", value: job.claimNumber },
    { icon: MapPin, label: "Site address", value: address },
    { icon: UserCog, label: "Project manager", value: job.manager },
    { icon: CalendarDays, label: "Created in PSA", value: job.createdPsa?.toLocaleDateString() },
    { icon: RefreshCw, label: "Last synced", value: job.syncedAt.toLocaleString() },
  ];
  const detail = (job.detail ?? null) as JobDetail | null;

  return (
    <>
      <Link href="/jobs" className="mb-5 inline-flex items-center gap-2 text-sm text-muted hover:text-ink">
        <ArrowLeft size={15} /> All jobs
      </Link>

      <div className="card mb-5 flex flex-wrap items-start justify-between gap-4 p-6">
        <div>
          <div className="font-mono text-sm text-cyan">{job.number}</div>
          <h1 className="mt-1 text-2xl font-semibold">{job.name}</h1>
          <span className={`mt-3 inline-block rounded-full px-3 py-1 text-xs font-medium ring-1 ${pill}`}>{job.status}</span>
        </div>
        {job.psaId > 0 && (
          <a className="btn-ghost inline-flex items-center gap-2" target="_blank" href={`${base}/`} rel="noreferrer">
            Open in PSA <ExternalLink size={14} />
          </a>
        )}
      </div>

      <div className="mb-5 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {facts.map(({ icon: Icon, label, value }) => (
          <div key={label} className="card flex items-start gap-3 p-4">
            <Icon size={16} className="mt-0.5 text-brand" />
            <div className="min-w-0">
              <div className="text-xs uppercase tracking-wider text-muted">{label}</div>
              <div className="mt-1 break-words text-sm">{value || "-"}</div>
            </div>
          </div>
        ))}
      </div>

      <JobTabs jobId={job.id} detail={detail} canFetch={job.psaId > 0} />
    </>
  );
}

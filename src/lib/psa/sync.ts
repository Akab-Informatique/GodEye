import { db } from "../db";
import { psaList, clean } from "./client";

// Job list columns (ListFilter): number, name, customer, claim#, address, state, city,
// project manager, created, status, psaId
export async function syncJobs() {
  const run = await db.syncRun.create({ data: { entity: "jobs", status: "running" } });
  try {
    const rows = await psaList("/Job/Job/ListFilter", 11, { option: "All" }, 50, (n) =>
      db.syncRun.update({ where: { id: run.id }, data: { fetched: n } }),
    );
    for (const r of rows) {
      const psaId = Number(r[10]);
      if (!psaId) continue;
      const data = {
        number: clean(r[0]),
        name: clean(r[1]),
        customer: clean(r[2]) || null,
        claimNumber: clean(r[3]) || null,
        address: clean(r[4]) || null,
        state: clean(r[5]) || null,
        city: clean(r[6]) || null,
        manager: clean(r[7]) || null,
        createdPsa: r[8] ? new Date(r[8]) : null,
        status: clean(r[9]),
        raw: r,
        syncedAt: new Date(),
      };
      await db.job.upsert({ where: { psaId }, update: data, create: { psaId, ...data } });
    }
    await db.syncRun.update({
      where: { id: run.id },
      data: { status: "ok", fetched: rows.length, finishedAt: new Date() },
    });
  } catch (e) {
    await db.syncRun.update({
      where: { id: run.id },
      data: { status: "error", message: (e as Error).message, finishedAt: new Date() },
    });
    throw e;
  }
}

import { fetchJobDetail } from "./detail";

/** Pull every tab of one job from PSA and store it on the Job row. */
export async function syncJobDetail(jobId: string) {
  const job = await db.job.findUniqueOrThrow({ where: { id: jobId } });
  if (job.psaId <= 0) throw new Error("Demo job - nothing to fetch from PSA");
  const detail = await fetchJobDetail(job.psaId);
  await db.job.update({ where: { id: jobId }, data: { detail: detail as object, syncedAt: new Date() } });
}

// ---- Bulk detail sync + scheduler -----------------------------------------------------------

const g = globalThis as unknown as { __godeyeSync?: { running: boolean; timer?: NodeJS.Timeout } };
const state = (g.__godeyeSync ??= { running: false });
export const isSyncRunning = () => state.running;

const HOUR = 36e5;

/**
 * Fetch full details for the jobs that need it most: never fetched first, then open jobs older
 * than 1 hour, then closed jobs older than 7 days. Limited per run so PSA is never hammered.
 */
export async function syncJobDetails(limit = 100, concurrency = 3) {
  const now = Date.now();
  const candidates = await db.job.findMany({
    where: { psaId: { gt: 0 } },
    select: { id: true, status: true, detail: true },
  });
  const age = (d: unknown) => {
    const t = Date.parse((d as { fetchedAt?: string } | null)?.fetchedAt ?? "");
    return Number.isNaN(t) ? Infinity : now - t;
  };
  const queue = candidates
    .map((j) => ({ ...j, age: age(j.detail) }))
    .filter((j) => j.age === Infinity || j.age > (j.status === "Closed" ? 168 * HOUR : HOUR))
    .sort((a, b) => (a.status === "Open" ? 0 : 1) - (b.status === "Open" ? 0 : 1) || b.age - a.age)
    .slice(0, limit);

  const run = await db.syncRun.create({ data: { entity: "job-details", status: "running" } });
  let done = 0;
  let failed = 0;
  let lastError = "";
  const workers = Array.from({ length: concurrency }, async () => {
    for (let j = queue.shift(); j; j = queue.shift()) {
      try {
        await syncJobDetail(j.id);
      } catch (e) {
        failed++;
        lastError = (e as Error).message;
      }
      done++;
      if (done % 5 === 0) await db.syncRun.update({ where: { id: run.id }, data: { fetched: done } });
    }
  });
  await Promise.all(workers);
  await db.syncRun.update({
    where: { id: run.id },
    data: {
      status: failed && failed === done ? "error" : "ok",
      fetched: done - failed,
      message: failed ? `${failed} failed. Last: ${lastError}` : null,
      finishedAt: new Date(),
    },
  });
}

/** Job list, then a batch of job details. One run at a time per server process. */
export async function runFullSync(detailLimit = 100) {
  if (state.running) return false;
  state.running = true;
  try {
    await syncJobs();
    await syncJobDetails(detailLimit);
  } finally {
    state.running = false;
  }
  return true;
}

/** Fire and forget: returns immediately, progress is visible on the PSA Sync page. */
export function startFullSync(detailLimit = 100) {
  if (state.running) return false;
  runFullSync(detailLimit).catch(() => {});
  return true;
}

/** Start the recurring sync (SYNC_INTERVAL_MINUTES, 0/empty = off). */
export function startScheduler() {
  const mins = Number(process.env.SYNC_INTERVAL_MINUTES ?? 0);
  if (!mins || state.timer || !process.env.PSA_USERNAME) return;
  const tick = () => runFullSync(Number(process.env.SYNC_DETAIL_BATCH ?? 100)).catch(() => {});
  state.timer = setInterval(tick, mins * 60_000);
  state.timer.unref?.();
  setTimeout(tick, 15_000).unref?.();
  console.log(`[godeye] PSA auto-sync every ${mins} min`);
}

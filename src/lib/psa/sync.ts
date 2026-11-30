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

"use server";
import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { db } from "./db";
import { requirePermission } from "./auth";
import { MODULES } from "./modules";
import { syncJobs, syncJobDetail, startFullSync } from "./psa/sync";

export async function saveUser(form: FormData) {
  await requirePermission("admin", "manage");
  const id = String(form.get("id") ?? "");
  const email = String(form.get("email")).trim().toLowerCase();
  const name = String(form.get("name")).trim();
  const roleId = String(form.get("roleId"));
  const active = form.get("active") === "on";
  const password = String(form.get("password") ?? "");
  const siteIds = form.getAll("siteIds").map(String);
  if (!email || !name || !roleId) return;
  let userId = id;
  if (id) {
    await db.user.update({
      where: { id },
      data: { email, name, roleId, active, ...(password ? { passwordHash: await bcrypt.hash(password, 12) } : {}) },
    });
  } else {
    if (password.length < 8) return;
    const u = await db.user.create({
      data: { email, name, roleId, active, passwordHash: await bcrypt.hash(password, 12) },
    });
    userId = u.id;
  }
  await db.userSite.deleteMany({ where: { userId } });
  if (siteIds.length) await db.userSite.createMany({ data: siteIds.map((siteId) => ({ userId, siteId })) });
  revalidatePath("/admin/users");
}

export async function saveRole(form: FormData) {
  await requirePermission("admin", "manage");
  const id = String(form.get("id") ?? "");
  const name = String(form.get("name")).trim();
  const description = String(form.get("description") ?? "").trim() || null;
  if (!name) return;
  const role = id
    ? await db.role.update({ where: { id }, data: { name, description } })
    : await db.role.create({ data: { name, description } });
  const valid = new Set(MODULES.flatMap((m) => m.actions.map((a) => `${m.key}:${a}`)));
  const chosen = form.getAll("perm").map(String).filter((p) => valid.has(p));
  await db.permission.deleteMany({ where: { roleId: role.id } });
  await db.permission.createMany({
    data: chosen.map((p) => {
      const [module, action] = p.split(":");
      return { roleId: role.id, module, action };
    }),
  });
  revalidatePath("/admin/roles");
}

export async function deleteRole(form: FormData) {
  await requirePermission("admin", "manage");
  const id = String(form.get("id"));
  const r = await db.role.findUnique({ where: { id }, include: { _count: { select: { users: true } } } });
  if (!r || r.system || r._count.users > 0) return;
  await db.role.delete({ where: { id } });
  revalidatePath("/admin/roles");
}

export async function runSync() {
  await requirePermission("sync", "manage");
  try {
    await syncJobs();
  } catch {
    /* recorded in SyncRun */
  }
  revalidatePath("/sync");
  revalidatePath("/jobs");
}

export async function refreshJobDetail(jobId: string) {
  await requirePermission("jobs", "view");
  try {
    await syncJobDetail(jobId);
  } catch (e) {
    return { error: (e as Error).message };
  }
  revalidatePath(`/jobs/${jobId}`);
  return { error: null };
}

export async function runFullSyncNow() {
  await requirePermission("sync", "manage");
  startFullSync(100);
  revalidatePath("/sync");
}

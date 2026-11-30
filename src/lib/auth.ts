import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { SignJWT, jwtVerify } from "jose";
import { db } from "./db";
import type { Action } from "./modules";

const COOKIE = "ge_session";
const secret = () => {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 16) throw new Error("SESSION_SECRET is missing or too short");
  return new TextEncoder().encode(s);
};

export async function createSession(userId: string) {
  const token = await new SignJWT({ uid: userId })
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime("7d")
    .sign(secret());
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.COOKIE_SECURE === "true",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function destroySession() {
  (await cookies()).delete(COOKIE);
}

export type SessionUser = NonNullable<Awaited<ReturnType<typeof getUser>>>;

export const getUser = cache(async () => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    const user = await db.user.findUnique({
      where: { id: String(payload.uid) },
      include: { role: { include: { permissions: true } } },
    });
    if (!user || !user.active) return null;
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      roleName: user.role.name,
      grants: new Set(user.role.permissions.map((p) => `${p.module}:${p.action}`)),
    };
  } catch {
    return null;
  }
});

export function can(user: SessionUser | null, module: string, action: Action = "view") {
  return !!user && user.grants.has(`${module}:${action}`);
}

export async function requireUser() {
  const u = await getUser();
  if (!u) redirect("/login");
  return u;
}

export async function requirePermission(module: string, action: Action = "view") {
  const u = await requireUser();
  if (!can(u, module, action)) redirect("/?denied=" + module);
  return u;
}

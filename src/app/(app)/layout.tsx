import Link from "next/link";
import { Eye, LogOut } from "lucide-react";
import { requireUser, can } from "@/lib/auth";
import { MODULES } from "@/lib/modules";
import { logout } from "@/lib/actions-auth";
import Nav from "@/components/nav";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const mods = MODULES.filter((m) => can(user, m.key, m.actions[0])).map((m) => ({
    key: m.key,
    label: m.label,
    href: m.href,
  }));
  const initials = user.name
    .split(" ")
    .map((s) => s[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  return (
    <div className="flex min-h-screen">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col bg-slate-950 p-4 text-slate-300 md:flex">
        <Link href="/" className="mb-8 flex items-center gap-3 px-2 pt-2">
          <div className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-400 text-white">
            <Eye size={18} />
          </div>
          <span className="text-lg font-semibold text-white">GodEye</span>
        </Link>
        <Nav modules={mods} />
        <div className="mt-auto flex items-center gap-3 rounded-xl bg-white/5 p-3">
          <div className="grid h-9 w-9 place-items-center rounded-full bg-indigo-500 text-xs font-semibold text-white">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-medium text-white">{user.name}</div>
            <div className="truncate text-xs text-slate-400">{user.roleName}</div>
          </div>
          <form action={logout}>
            <button title="Sign out" className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white">
              <LogOut size={16} />
            </button>
          </form>
        </div>
      </aside>
      <main className="min-w-0 flex-1">
        <div className="border-b border-line bg-white px-4 py-3 md:hidden">
          <Nav modules={mods} mobile />
        </div>
        <div className="mx-auto max-w-7xl p-6 md:p-8">{children}</div>
      </main>
    </div>
  );
}

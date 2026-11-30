import Link from "next/link";
import { Eye, LogOut, Search } from "lucide-react";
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
      <aside className="sticky top-0 hidden h-screen w-[260px] shrink-0 flex-col border-r border-line bg-black/20 p-4 backdrop-blur-xl md:flex">
        <Link href="/" className="mb-8 flex items-center gap-3 px-2 pt-2">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-brand to-cyan text-slate-950 shadow-lg shadow-brand/30">
            <Eye size={20} strokeWidth={2.5} />
          </div>
          <div>
            <div className="text-[17px] font-semibold leading-tight tracking-tight">GodEye</div>
            <div className="font-mono text-[10px] uppercase tracking-[.2em] text-muted">Steamatic OS</div>
          </div>
        </Link>
        <div className="mb-2 px-3 font-mono text-[10px] uppercase tracking-[.2em] text-muted">Modules</div>
        <Nav modules={mods} />
        <div className="mt-auto rounded-2xl border border-line bg-white/[.04] p-3">
          <div className="flex items-center gap-3">
            <div className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-brand to-cyan text-xs font-bold text-slate-950">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-medium">{user.name}</div>
              <div className="truncate text-xs text-muted">{user.roleName}</div>
            </div>
            <form action={logout}>
              <button title="Sign out" className="rounded-lg p-2 text-muted transition hover:bg-white/10 hover:text-ink">
                <LogOut size={16} />
              </button>
            </form>
          </div>
        </div>
      </aside>
      <main className="min-w-0 flex-1">
        <header className="sticky top-0 z-10 flex items-center gap-3 border-b border-line bg-[#070a13]/70 px-6 py-3 backdrop-blur-xl">
          <div className="flex w-full max-w-md items-center gap-2 rounded-xl border border-line bg-white/5 px-3 py-2 text-sm text-muted">
            <Search size={15} />
            <span>Search jobs, claims, customers...</span>
            <kbd className="ml-auto rounded-md border border-line px-1.5 font-mono text-[10px]">Ctrl K</kbd>
          </div>
          <div className="ml-auto flex items-center gap-2 text-xs">
            <span className="chip chip-on">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" /> Steamatic VSL
            </span>
          </div>
        </header>
        <div className="border-b border-line px-4 py-3 md:hidden">
          <Nav modules={mods} mobile />
        </div>
        <div className="mx-auto max-w-7xl p-6 md:p-8">{children}</div>
      </main>
    </div>
  );
}

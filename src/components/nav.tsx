"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MODULES } from "@/lib/modules";

type M = { key: string; label: string; href: string };

export default function Nav({ modules, mobile }: { modules: M[]; mobile?: boolean }) {
  const path = usePathname();
  const isActive = (m: M) => (m.href === "/" ? path === "/" : path.startsWith("/" + m.href.split("/")[1]));
  return (
    <nav className={mobile ? "flex gap-2 overflow-x-auto" : "space-y-1"}>
      {modules.map((m) => {
        const Icon = MODULES.find((x) => x.key === m.key)!.icon;
        const on = isActive(m);
        const cls = mobile
          ? `whitespace-nowrap rounded-lg px-3 py-1.5 text-sm ${on ? "bg-brand/20 text-ink" : "text-muted"}`
          : `group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
              on ? "bg-brand/15 text-ink" : "text-muted hover:bg-white/5 hover:text-ink"
            }`;
        return (
          <Link key={m.key} href={m.href} className={cls}>
            {!mobile && on && (
              <span className="absolute -left-4 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r-full bg-gradient-to-b from-brand to-cyan shadow-[0_0_14px_var(--brand)]" />
            )}
            {!mobile && <Icon size={18} className={on ? "text-cyan" : ""} />}
            {m.label}
          </Link>
        );
      })}
    </nav>
  );
}

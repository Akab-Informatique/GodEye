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
          ? `whitespace-nowrap rounded-lg px-3 py-1.5 text-sm ${on ? "bg-indigo-600 text-white" : "text-slate-600"}`
          : `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
              on ? "bg-gradient-to-r from-indigo-600 to-indigo-500 text-white shadow" : "hover:bg-white/10 hover:text-white"
            }`;
        return (
          <Link key={m.key} href={m.href} className={cls}>
            {!mobile && <Icon size={18} />}
            {m.label}
          </Link>
        );
      })}
    </nav>
  );
}

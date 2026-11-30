"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export default function Tabs({ tabs }: { tabs: { label: string; href: string }[] }) {
  const path = usePathname();
  return (
    <div className="mb-6 inline-flex gap-1 rounded-2xl border border-line bg-white/[.04] p-1">
      {tabs.map((t) => (
        <Link
          key={t.href}
          href={t.href}
          className={`rounded-xl px-4 py-2 text-sm font-medium transition ${
            path.startsWith(t.href) ? "bg-brand/20 text-ink shadow-inner" : "text-muted hover:text-ink"
          }`}
        >
          {t.label}
        </Link>
      ))}
    </div>
  );
}

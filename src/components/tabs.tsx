"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export default function Tabs({ tabs }: { tabs: { label: string; href: string }[] }) {
  const path = usePathname();
  return (
    <div className="mb-6 flex gap-1 border-b border-line">
      {tabs.map((t) => (
        <Link
          key={t.href}
          href={t.href}
          className={`-mb-px border-b-2 px-4 py-2.5 text-sm font-medium transition ${
            path.startsWith(t.href) ? "border-brand text-brand" : "border-transparent text-muted hover:text-ink"
          }`}
        >
          {t.label}
        </Link>
      ))}
    </div>
  );
}

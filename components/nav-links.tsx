"use client";

import { ListChecks, Newspaper, Presentation, Terminal } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/", label: "피드", icon: Newspaper, key: "posts" },
  { href: "/decks", label: "프레젠테이션", icon: Presentation, key: "decks" },
  { href: "/tasks", label: "작업", icon: ListChecks, key: "tasks" },
  { href: "/docs", label: "API / llms.txt", icon: Terminal, key: null },
] as const;

export function NavLinks({ counts }: { counts?: { posts: number; decks: number; tasks: number } }) {
  const pathname = usePathname();
  return (
    <nav aria-label="주 메뉴" className="flex gap-1 overflow-x-auto [scrollbar-width:none] lg:flex-col lg:overflow-visible">
      {ITEMS.map(({ href, label, icon: Icon, key }) => {
        const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`flex shrink-0 items-center justify-between gap-3 rounded border px-2 py-2 transition-colors ${
              active
                ? "border-line bg-surface-low text-primary"
                : "border-transparent text-ink-soft hover:bg-surface-low hover:text-ink"
            }`}
          >
            <span className="flex items-center gap-2">
              <Icon size={16} aria-hidden />
              <span className="text-[13px] font-semibold leading-[18px]">{label}</span>
            </span>
            {key && counts ? (
              <span className="font-mono text-[11px] tabular-nums text-ink-soft">{counts[key]}</span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}

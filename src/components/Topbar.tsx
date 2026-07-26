"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";
import { useCurrentUserEmail } from "@/lib/use-current-user";
import { NAV_ITEMS } from "@/lib/nav-items";

export function Topbar() {
  const pathname = usePathname();
  const email = useCurrentUserEmail();

  return (
    <header className="sticky top-0 z-10 bg-white border-b border-slate-200">
      <div className="h-14 flex items-center justify-between px-4 md:px-6">
        <Link href="/" className="md:hidden font-semibold text-slate-900 text-sm">
          LinkFlow
        </Link>
        <div className="hidden md:block" />
        <Link href="/settings" className="flex items-center gap-3 rounded-md px-2 py-1 hover:bg-slate-50">
          <div className="h-8 w-8 rounded-full bg-slate-200 flex items-center justify-center text-xs font-semibold text-slate-600">
            {email ? email.slice(0, 1).toUpperCase() : "?"}
          </div>
          <span className="hidden sm:block text-sm text-slate-600">{email ?? "読み込み中…"}</span>
        </Link>
      </div>
      <nav className="md:hidden flex border-t border-slate-200">
        {NAV_ITEMS.map((item) => {
          const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={clsx(
                "flex-1 flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium",
                active ? "text-emerald-700" : "text-slate-500"
              )}
            >
              <Icon size={18} strokeWidth={2} />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}

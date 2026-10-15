"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export interface NavItem {
  href: string;
  label: string;
  /** Solo cabe a partir de 1280 px (xl). */
  wide?: boolean;
}

/** Enlaces principales de escritorio con el estado «sección actual» (aria-current). */
export function NavLinks({ items }: { items: NavItem[] }) {
  const pathname = (usePathname() ?? "/").replace(/^\/(va|en)(?=\/|$)/, "") || "/";
  return (
    <>
      {items.map((n) => {
        const active = pathname === n.href || pathname.startsWith(`${n.href}/`);
        return (
          <Link
            key={n.href}
            href={n.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "rounded-full px-2 py-1.5 text-sm font-medium whitespace-nowrap transition xl:px-3",
              n.wide ? "hidden xl:inline-flex" : "inline-flex",
              active ? "bg-sea/10 text-sea-deep" : "text-foreground/80 hover:bg-muted hover:text-foreground",
            )}
          >
            {n.label}
          </Link>
        );
      })}
    </>
  );
}

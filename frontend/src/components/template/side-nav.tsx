"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export interface SideNavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  exact?: boolean;
}

interface SideNavProps {
  items: SideNavItem[];
  className?: string;
}

function Links({ items, className, pathname }: SideNavProps & { pathname: string | null }) {
  return (
    <nav className={cn("flex gap-1 overflow-x-auto [scrollbar-width:none] lg:flex-col", className)}>
      {items.map(({ href, label, icon: Icon, exact }) => {
        const active = pathname !== null && (exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`));
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex h-10 shrink-0 items-center gap-3 whitespace-nowrap rounded-sm px-3 text-body-sm",
              active ? "bg-primary-soft font-semibold text-primary" : "text-ink-muted hover:bg-surface-muted hover:text-ink",
            )}
          >
            <Icon aria-hidden className="size-[18px] shrink-0" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

function ActiveLinks(props: SideNavProps) {
  return <Links {...props} pathname={usePathname()} />;
}

export function SideNav(props: SideNavProps) {
  return (
    <Suspense fallback={<Links {...props} pathname={null} />}>
      <ActiveLinks {...props} />
    </Suspense>
  );
}

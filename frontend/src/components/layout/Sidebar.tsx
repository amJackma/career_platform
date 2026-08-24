"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { FileText, Home, Layers, LayoutTemplate, Settings, Users, UserSquare2 } from "lucide-react";

import type { NavigationItem } from "@/lib/types";
import { cn } from "@/lib/utils";

const iconMap = {
  Dashboard: Home,
  Candidates: Users,
  Profiles: UserSquare2,
  Resumes: FileText,
  References: Layers,
  Templates: LayoutTemplate,
  Settings,
};

export const navigationItems: NavigationItem[] = [
  { label: "Dashboard", href: "/dashboard" },
  { label: "Candidates", href: "/candidates" },
  { label: "Profiles", href: "/profiles" },
  { label: "Resumes", href: "/resumes" },
  { label: "References", href: "/references" },
  { label: "Templates", href: "/templates" },
  { label: "Settings", href: "/settings" },
];

interface SidebarProps {
  onNavigate?: () => void;
}

export function Sidebar({ onNavigate }: SidebarProps) {
  const pathname = usePathname();

  return (
    <aside className="flex h-full w-64 flex-col border-r bg-white">
      <div className="border-b px-5 py-4">
        <Link href="/dashboard" className="block rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <p className="text-sm font-semibold text-slate-950">Career Platform</p>
          <p className="text-xs text-slate-500">Resume Builder</p>
        </Link>
      </div>
      <nav aria-label="Primary navigation" className="flex-1 space-y-1 px-3 py-4">
        {navigationItems.map((item) => {
          const Icon = iconMap[item.label as keyof typeof iconMap];
          const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              className={cn(
                "flex h-9 items-center gap-3 rounded-md px-3 text-sm font-medium text-slate-600 outline-none transition-colors hover:bg-slate-100 hover:text-slate-950 focus-visible:ring-2 focus-visible:ring-ring",
                isActive && "bg-slate-100 text-slate-950",
              )}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}

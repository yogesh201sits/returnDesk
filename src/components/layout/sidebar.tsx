"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Inbox,
  PlusCircle,
  Archive,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";

interface SidebarProps {
  onNavClick?: () => void;
}

export function Sidebar({ onNavClick }: SidebarProps) {
  const pathname = usePathname();

  const navItems = [
    {
      label: "Dashboard",
      href: "/dashboard",
      icon: LayoutDashboard,
      active: pathname === "/dashboard",
    },
    {
      label: "All Requests",
      href: "/requests",
      icon: Inbox,
      active: pathname === "/requests" || (pathname.startsWith("/requests/") && pathname !== "/requests/new"),
    },
    {
      label: "New Request",
      href: "/requests/new",
      icon: PlusCircle,
      active: pathname === "/requests/new",
    },
    {
      label: "Archived",
      href: "/archived",
      icon: Archive,
      active: pathname === "/archived",
    },
  ];

  return (
    <aside className="w-64 bg-white border-r border-zinc-200/80 flex flex-col h-full select-none">
      {/* Brand Header */}
      <div className="h-16 flex items-center px-6 border-b border-zinc-100 gap-3">
        <div className="h-9 w-9 rounded-xl bg-yellow-400 flex items-center justify-center text-zinc-950 font-black shadow-sm ring-2 ring-yellow-400/20">
          <RotateCcw className="h-5 w-5 stroke-[2.5]" />
        </div>
        <div>
          <span className="font-bold text-base tracking-tight text-zinc-900 flex items-center gap-1.5">
            ReturnDesk
          </span>
          <p className="text-[11px] text-zinc-500 font-medium">Returns Support Desk</p>
        </div>
      </div>

      {/* Navigation Sections */}
      <div className="flex-1 py-5 px-3 space-y-6 overflow-y-auto">
        <div>
          <p className="px-3 text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-2">
            Overview
          </p>
          <nav className="space-y-1">
            {navItems.slice(0, 3).map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onNavClick}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                    item.active
                      ? "bg-yellow-400 text-zinc-950 font-semibold shadow-xs"
                      : "text-zinc-600 hover:text-zinc-950 hover:bg-zinc-100/70"
                  }`}
                >
                  <Icon className={`h-4 w-4 ${item.active ? "text-zinc-950 stroke-[2.2]" : "text-zinc-500"}`} />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div>
          <p className="px-3 text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-2">
            Desk Management
          </p>
          <nav className="space-y-1">
            {navItems.slice(3).map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onNavClick}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                    item.active
                      ? "bg-yellow-400 text-zinc-950 font-semibold shadow-xs"
                      : "text-zinc-600 hover:text-zinc-950 hover:bg-zinc-100/70"
                  }`}
                >
                  <Icon className={`h-4 w-4 ${item.active ? "text-zinc-950 stroke-[2.2]" : "text-zinc-500"}`} />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Footer Info */}
      <div className="p-4 border-t border-zinc-100 text-xs bg-zinc-50/50">
        <div className="flex items-center gap-2 text-zinc-700 font-medium">
          <ShieldCheck className="h-4 w-4 text-emerald-600" />
          <span>Rules Enforced (Server)</span>
        </div>
        <p className="text-[11px] text-zinc-500 mt-1">Neon PostgreSQL Connected</p>
      </div>
    </aside>
  );
}

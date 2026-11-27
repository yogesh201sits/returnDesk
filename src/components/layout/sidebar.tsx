"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Inbox,
  PlusCircle,
  Archive,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

interface SidebarProps {
  onNavClick?: () => void;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  isMobile?: boolean;
}

export function Sidebar({
  onNavClick,
  collapsed = false,
  onToggleCollapse,
  isMobile = false,
}: SidebarProps) {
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
    <aside
      className={`bg-white border-r border-zinc-200/80 flex flex-col h-full select-none transition-all duration-250 ease-in-out ${
        collapsed ? "w-20" : "w-64"
      }`}
    >
      {/* Brand Header */}
      <div
        className={`h-16 flex items-center border-b border-zinc-100 ${
          collapsed ? "justify-center px-2" : "justify-between px-5"
        }`}
      >
        <Link
          href="/dashboard"
          onClick={onNavClick}
          className="flex items-center gap-3 overflow-hidden group"
          title="ReturnDesk Home"
        >
          <div className="h-9 w-9 rounded-xl overflow-hidden flex items-center justify-center shrink-0 shadow-2xs ring-1 ring-zinc-200/80 group-hover:ring-yellow-400 transition-all">
            <Image
              src="/logo.png"
              alt="ReturnDesk Logo"
              width={36}
              height={36}
              className="w-full h-full object-cover"
              priority
            />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <span className="font-bold text-base tracking-tight text-zinc-900 block truncate">
                ReturnDesk
              </span>
              <p className="text-[11px] text-zinc-500 font-medium truncate">
                Returns Support Desk
              </p>
            </div>
          )}
        </Link>
      </div>

      {/* Navigation Sections */}
      <div className={`flex-1 py-5 space-y-6 overflow-y-auto ${collapsed ? "px-2" : "px-3"}`}>
        <div>
          {!collapsed && (
            <p className="px-3 text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-2">
              Overview
            </p>
          )}
          <nav className="space-y-1">
            {navItems.slice(0, 3).map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onNavClick}
                  title={collapsed ? item.label : undefined}
                  className={`flex items-center rounded-xl text-sm font-medium transition-all ${
                    collapsed
                      ? "justify-center h-11 w-11 mx-auto"
                      : "gap-3 px-3.5 py-2.5"
                  } ${
                    item.active
                      ? "bg-yellow-400 text-zinc-950 font-semibold shadow-xs"
                      : "text-zinc-600 hover:text-zinc-950 hover:bg-zinc-100/70"
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      item.active ? "text-zinc-950 stroke-[2.3]" : "text-zinc-500"
                    }`}
                  />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </Link>
              );
            })}
          </nav>
        </div>

        <div>
          {!collapsed && (
            <p className="px-3 text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-2">
              Desk Management
            </p>
          )}
          {collapsed && <div className="border-t border-zinc-100 my-2" />}
          <nav className="space-y-1">
            {navItems.slice(3).map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onNavClick}
                  title={collapsed ? item.label : undefined}
                  className={`flex items-center rounded-xl text-sm font-medium transition-all ${
                    collapsed
                      ? "justify-center h-11 w-11 mx-auto"
                      : "gap-3 px-3.5 py-2.5"
                  } ${
                    item.active
                      ? "bg-yellow-400 text-zinc-950 font-semibold shadow-xs"
                      : "text-zinc-600 hover:text-zinc-950 hover:bg-zinc-100/70"
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      item.active ? "text-zinc-950 stroke-[2.3]" : "text-zinc-500"
                    }`}
                  />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </Link>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Collapse / Expand Toggle Button (Desktop Only) */}
      {!isMobile && onToggleCollapse && (
        <div className="p-3 border-t border-zinc-100 flex items-center justify-center">
          <button
            type="button"
            onClick={onToggleCollapse}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className={`flex items-center gap-2 rounded-xl text-xs font-semibold text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 transition-colors ${
              collapsed ? "h-9 w-9 justify-center" : "w-full px-3 py-2 justify-between"
            }`}
          >
            {!collapsed && <span>Collapse Sidebar</span>}
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        </div>
      )}
    </aside>
  );
}

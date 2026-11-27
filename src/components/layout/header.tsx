"use client";

import React, { useState } from "react";
import Link from "next/link";
import { format } from "date-fns";
import { Menu, X, Plus } from "lucide-react";
import { Sidebar } from "./sidebar";

interface HeaderProps {
  title?: string;
  description?: string;
}

export function Header({ title, description }: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [todayFormatted, setTodayFormatted] = useState("");

  React.useEffect(() => {
    setTodayFormatted(format(new Date(), "EEEE, MMMM d, yyyy"));
  }, []);

  return (
    <>
      <header className="h-16 bg-white border-b border-zinc-200/80 px-4 sm:px-8 flex items-center justify-between sticky top-0 z-30">
        {/* Left Section: Mobile toggle & Title */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="md:hidden p-2 rounded-lg text-zinc-600 hover:text-zinc-950 hover:bg-zinc-100 focus:outline-none"
            aria-label="Open mobile menu"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div>
            {title ? (
              <h1 className="text-lg font-bold text-zinc-900 leading-tight tracking-tight">
                {title}
              </h1>
            ) : null}
            {description ? (
              <p className="text-xs text-zinc-500 hidden sm:block">{description}</p>
            ) : null}
          </div>
        </div>

        {/* Right Section: Date & Quick Actions */}
        <div className="flex items-center gap-3">
          <div className="hidden lg:flex items-center text-xs font-medium text-zinc-500 bg-zinc-50 border border-zinc-200/70 px-3 py-1.5 rounded-full">
            <span>{todayFormatted}</span>
          </div>

          <Link
            href="/requests/new"
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-yellow-400 hover:bg-yellow-500 text-zinc-950 font-semibold text-xs sm:text-sm shadow-xs transition-colors"
          >
            <Plus className="h-4 w-4 stroke-[2.5]" />
            <span>New Request</span>
          </Link>
        </div>
      </header>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-zinc-950/40 backdrop-blur-xs transition-opacity"
            onClick={() => setMobileMenuOpen(false)}
          />

          {/* Drawer content */}
          <div className="relative flex-1 flex flex-col max-w-xs w-full bg-white z-10 shadow-2xl">
            <div className="absolute top-3 right-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 rounded-lg text-zinc-500 hover:bg-zinc-100"
                aria-label="Close menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <Sidebar onNavClick={() => setMobileMenuOpen(false)} isMobile={true} />
          </div>
        </div>
      )}
    </>
  );
}

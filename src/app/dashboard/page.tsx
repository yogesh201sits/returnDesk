"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { format } from "date-fns";
import { AppShell } from "@/components/layout/app-shell";
import { StatusBadge } from "@/components/ui/status-badge";
import { ReasonBadge } from "@/components/ui/reason-badge";
import {
  Inbox,
  Clock,
  CheckCircle2,
  XCircle,
  ArrowRight,
  TrendingUp,
  AlertCircle,
  RefreshCw,
  Plus,
} from "lucide-react";
import { RequestStatus, ReturnReason } from "@prisma/client";

interface DashboardStats {
  stats: {
    total: number;
    open: number;
    inReview: number;
    approved: number;
    rejected: number;
    completed: number;
  };
  recentRequests: Array<{
    id: string;
    reference: string;
    orderId: string;
    itemName: string;
    quantity: number;
    reason: ReturnReason;
    status: RequestStatus;
    createdAt: string;
    customer: {
      name: string;
      email: string;
    };
  }>;
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStats = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch("/api/dashboard/stats");
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error?.message || "Failed to load dashboard statistics");
      }
      setData(json.data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  const stats = data?.stats;

  return (
    <AppShell
      title="Dashboard"
      description="Real-time returns desk performance and workload overview"
    >
      <div className="space-y-8">
        {/* Top Welcome Banner */}
        <div className="bg-white border border-zinc-200/80 rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xs">
          <div>
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-yellow-400/20 text-yellow-900 text-xs font-semibold mb-2">
              <TrendingUp className="h-3.5 w-3.5" />
              <span>Live Support Operations</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-zinc-900 tracking-tight">
              Returns Management Desk
            </h2>
            <p className="text-sm text-zinc-500 mt-1">
              Active intake, triaging, resolutions, and lifecycle management for customer return requests.
            </p>
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto">
            <button
              type="button"
              onClick={fetchStats}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-700 text-xs sm:text-sm font-medium transition-colors"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
              <span>Refresh</span>
            </button>
            <Link
              href="/requests/new"
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-yellow-400 hover:bg-yellow-500 text-zinc-950 font-semibold text-xs sm:text-sm shadow-xs transition-colors shrink-0"
            >
              <Plus className="h-4 w-4 stroke-[2.5]" />
              <span>New Request</span>
            </Link>
          </div>
        </div>

        {/* Error State */}
        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-4 text-sm text-rose-800 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <AlertCircle className="h-5 w-5 text-rose-600 shrink-0" />
              <span>{error}</span>
            </div>
            <button
              onClick={fetchStats}
              className="text-xs font-semibold underline hover:no-underline ml-4"
            >
              Retry
            </button>
          </div>
        )}

        {/* 4 Primary Statistics Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {/* Card 1: Total */}
          <div className="bg-white border border-zinc-200/80 rounded-xl p-5 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wider text-zinc-500">
                Total Requests
              </span>
              <div className="h-8 w-8 rounded-lg bg-zinc-100 flex items-center justify-center text-zinc-700">
                <Inbox className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-4">
              <div className="text-3xl font-extrabold text-zinc-900 tracking-tight">
                {loading ? "..." : stats?.total ?? 0}
              </div>
              <p className="text-xs text-zinc-500 mt-1">Active desk workload in database</p>
            </div>
          </div>

          {/* Card 2: Open */}
          <div className="bg-white border border-zinc-200/80 rounded-xl p-5 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wider text-amber-700 font-semibold">
                Open Requests
              </span>
              <div className="h-8 w-8 rounded-lg bg-amber-50 border border-amber-200/60 flex items-center justify-center text-amber-700">
                <Clock className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-4">
              <div className="text-3xl font-extrabold text-amber-600 tracking-tight">
                {loading ? "..." : stats?.open ?? 0}
              </div>
              <p className="text-xs text-zinc-500 mt-1">Awaiting triage & review</p>
            </div>
          </div>

          {/* Card 3: In Review */}
          <div className="bg-white border border-zinc-200/80 rounded-xl p-5 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wider text-sky-700 font-semibold">
                In Review
              </span>
              <div className="h-8 w-8 rounded-lg bg-sky-50 border border-sky-200/60 flex items-center justify-center text-sky-700">
                <RefreshCw className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-4">
              <div className="text-3xl font-extrabold text-sky-600 tracking-tight">
                {loading ? "..." : stats?.inReview ?? 0}
              </div>
              <p className="text-xs text-zinc-500 mt-1">Being examined by agents</p>
            </div>
          </div>

          {/* Card 4: Approved */}
          <div className="bg-white border border-zinc-200/80 rounded-xl p-5 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wider text-emerald-700 font-semibold">
                Approved
              </span>
              <div className="h-8 w-8 rounded-lg bg-emerald-50 border border-emerald-200/60 flex items-center justify-center text-emerald-700">
                <CheckCircle2 className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-4">
              <div className="text-3xl font-extrabold text-emerald-600 tracking-tight">
                {loading ? "..." : stats?.approved ?? 0}
              </div>
              <p className="text-xs text-zinc-500 mt-1">Resolution decided & actioned</p>
            </div>
          </div>
        </div>

        {/* Secondary Status Metrics Bar */}
        <div className="bg-zinc-100/80 border border-zinc-200/80 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4 text-xs font-medium text-zinc-600">
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-rose-500" />
              <span>Rejected: <strong className="text-zinc-900 font-bold">{stats?.rejected ?? 0}</strong></span>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-zinc-500" />
              <span>Completed: <strong className="text-zinc-900 font-bold">{stats?.completed ?? 0}</strong></span>
            </div>
          </div>
          <Link
            href="/requests"
            className="inline-flex items-center gap-1.5 text-zinc-900 hover:text-yellow-600 font-semibold group"
          >
            <span>View All Requests</span>
            <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
          </Link>
        </div>

        {/* Recent Requests Section */}
        <div className="bg-white border border-zinc-200/80 rounded-2xl overflow-hidden shadow-xs">
          <div className="p-5 sm:p-6 border-b border-zinc-100 flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-zinc-900">Recent Return Requests</h3>
              <p className="text-xs text-zinc-500 mt-0.5">Latest requests submitted across the store</p>
            </div>
            <Link
              href="/requests"
              className="text-xs font-semibold text-zinc-700 hover:text-zinc-950 inline-flex items-center gap-1"
            >
              <span>Explore Table</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {/* Desktop Table View */}
          <div className="hidden sm:block overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-zinc-50 text-zinc-500 font-semibold text-xs border-b border-zinc-200/80">
                <tr>
                  <th className="py-3 px-6">Reference</th>
                  <th className="py-3 px-6">Customer</th>
                  <th className="py-3 px-6">Order</th>
                  <th className="py-3 px-6">Item</th>
                  <th className="py-3 px-6">Reason</th>
                  <th className="py-3 px-6">Status</th>
                  <th className="py-3 px-6">Date</th>
                  <th className="py-3 px-6 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 text-zinc-800">
                {loading ? (
                  Array.from({ length: 5 }).map((_, idx) => (
                    <tr key={idx} className="animate-pulse">
                      <td colSpan={8} className="py-4 px-6">
                        <div className="h-4 bg-zinc-100 rounded w-full" />
                      </td>
                    </tr>
                  ))
                ) : data?.recentRequests && data.recentRequests.length > 0 ? (
                  data.recentRequests.map((req) => (
                    <tr key={req.id} className="hover:bg-zinc-50/70 transition-colors">
                      <td className="py-3.5 px-6 font-mono font-semibold text-xs text-zinc-900">
                        {req.reference}
                      </td>
                      <td className="py-3.5 px-6">
                        <div className="font-medium text-zinc-900">{req.customer.name}</div>
                        <div className="text-xs text-zinc-500">{req.customer.email}</div>
                      </td>
                      <td className="py-3.5 px-6 font-mono text-xs text-zinc-600">
                        {req.orderId}
                      </td>
                      <td className="py-3.5 px-6 text-zinc-800 max-w-xs truncate">
                        {req.itemName}
                        {req.quantity > 1 ? ` (x${req.quantity})` : ""}
                      </td>
                      <td className="py-3.5 px-6">
                        <ReasonBadge reason={req.reason} />
                      </td>
                      <td className="py-3.5 px-6">
                        <StatusBadge status={req.status} size="sm" />
                      </td>
                      <td className="py-3.5 px-6 text-xs text-zinc-500 whitespace-nowrap">
                        {format(new Date(req.createdAt), "MMM d, yyyy")}
                      </td>
                      <td className="py-3.5 px-6 text-right">
                        <Link
                          href={`/requests/${req.id}`}
                          className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1.5 rounded-lg bg-zinc-100 hover:bg-yellow-400 hover:text-zinc-950 text-zinc-700 transition-colors"
                        >
                          <span>View</span>
                          <ArrowRight className="h-3 w-3" />
                        </Link>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-zinc-500 text-sm">
                      No requests found. Seed database or create your first request.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Mobile Card View (<640px) */}
          <div className="sm:hidden divide-y divide-zinc-100">
            {loading ? (
              <div className="p-4 space-y-3">
                <div className="h-16 bg-zinc-100 rounded-lg animate-pulse" />
                <div className="h-16 bg-zinc-100 rounded-lg animate-pulse" />
              </div>
            ) : data?.recentRequests && data.recentRequests.length > 0 ? (
              data.recentRequests.map((req) => (
                <div key={req.id} className="p-4 space-y-2.5 hover:bg-zinc-50/70 transition-colors">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-xs text-zinc-900">
                      {req.reference}
                    </span>
                    <StatusBadge status={req.status} size="sm" />
                  </div>
                  <div>
                    <h4 className="font-medium text-sm text-zinc-900">{req.customer.name}</h4>
                    <p className="text-xs text-zinc-500">{req.orderId} • {req.itemName}</p>
                  </div>
                  <div className="flex items-center justify-between pt-1">
                    <ReasonBadge reason={req.reason} />
                    <Link
                      href={`/requests/${req.id}`}
                      className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded bg-yellow-400 text-zinc-950"
                    >
                      <span>View</span>
                      <ArrowRight className="h-3 w-3" />
                    </Link>
                  </div>
                </div>
              ))
            ) : (
              <div className="p-6 text-center text-zinc-500 text-xs">
                No requests found.
              </div>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}

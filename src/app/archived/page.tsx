"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { format } from "date-fns";
import { AppShell } from "@/components/layout/app-shell";
import { StatusBadge } from "@/components/ui/status-badge";
import { ReasonBadge } from "@/components/ui/reason-badge";
import { Archive, ShieldAlert, AlertCircle, RefreshCw } from "lucide-react";
import { RequestStatus, ReturnReason } from "@prisma/client";

interface ArchivedItem {
  id: string;
  reference: string;
  orderId: string;
  itemName: string;
  quantity: number;
  reason: ReturnReason;
  status: RequestStatus;
  deletedAt: string;
  createdAt: string;
  customer: {
    name: string;
    email: string;
  };
}

export default function ArchivedPage() {
  const [archived, setArchived] = useState<ArchivedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchArchived = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch("/api/archived");
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error?.message || "Failed to load archived requests");
      }
      setArchived(json.data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchArchived();
  }, []);

  return (
    <AppShell
      title="Archived Requests"
      description="Permanent audit repository for soft-deleted desk requests (Rule 5)"
    >
      <div className="space-y-6">
        {/* Compliance Notice Banner */}
        <div className="bg-amber-50/70 border border-amber-200/80 rounded-2xl p-5 flex items-start gap-3.5 shadow-2xs">
          <ShieldAlert className="h-5 w-5 text-amber-700 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h4 className="text-sm font-bold text-amber-950">
              Soft Deletion & Audit Compliance (Rule 5)
            </h4>
            <p className="text-xs text-amber-800 leading-relaxed">
              When a return request in Open or Rejected status is removed from the desk, it is never destroyed in the database.
              Standard list and details endpoints filter out removed records (returning 404), while this dedicated audit view preserves the historical record.
            </p>
          </div>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <AlertCircle className="h-5 w-5 text-rose-600 shrink-0" />
              <span>{error}</span>
            </div>
            <button
              onClick={fetchArchived}
              className="text-xs font-semibold underline hover:no-underline"
            >
              Retry
            </button>
          </div>
        )}

        {/* Table Container */}
        <div className="bg-white border border-zinc-200/80 rounded-2xl overflow-hidden shadow-xs">
          <div className="p-5 border-b border-zinc-100 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-zinc-900">Soft-Deleted Records</h3>
              <p className="text-xs text-zinc-500 mt-0.5">
                {archived.length} {archived.length === 1 ? "record" : "records"} archived
              </p>
            </div>
            <button
              type="button"
              onClick={fetchArchived}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 text-xs font-semibold text-zinc-700 hover:bg-zinc-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              <span>Refresh</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-zinc-50 text-zinc-500 font-semibold text-xs border-b border-zinc-200/80">
                <tr>
                  <th className="py-3 px-6">Reference</th>
                  <th className="py-3 px-6">Customer</th>
                  <th className="py-3 px-6">Order</th>
                  <th className="py-3 px-6">Item</th>
                  <th className="py-3 px-6">Reason</th>
                  <th className="py-3 px-6">Status at Removal</th>
                  <th className="py-3 px-6">Removed At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 text-zinc-800 text-xs">
                {loading ? (
                  Array.from({ length: 3 }).map((_, idx) => (
                    <tr key={idx} className="animate-pulse">
                      <td colSpan={7} className="py-4 px-6">
                        <div className="h-4 bg-zinc-100 rounded w-full" />
                      </td>
                    </tr>
                  ))
                ) : archived.length > 0 ? (
                  archived.map((item) => (
                    <tr key={item.id} className="hover:bg-zinc-50/70 transition-colors">
                      <td className="py-3 px-6 font-mono font-bold text-zinc-900">
                        {item.reference}
                      </td>
                      <td className="py-3 px-6">
                        <span className="font-semibold text-zinc-900 block">{item.customer.name}</span>
                        <span className="text-[11px] text-zinc-500">{item.customer.email}</span>
                      </td>
                      <td className="py-3 px-6 font-mono text-zinc-600">{item.orderId}</td>
                      <td className="py-3 px-6 text-zinc-800 max-w-xs truncate">
                        {item.itemName} (x{item.quantity})
                      </td>
                      <td className="py-3 px-6">
                        <ReasonBadge reason={item.reason} />
                      </td>
                      <td className="py-3 px-6">
                        <StatusBadge status={item.status} size="sm" />
                      </td>
                      <td className="py-3 px-6 text-zinc-500 whitespace-nowrap">
                        {format(new Date(item.deletedAt), "MMM d, yyyy • h:mm a")}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-zinc-400">
                      No soft-deleted requests currently in archive.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AppShell>
  );
}

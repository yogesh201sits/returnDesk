"use client";

import React, { useEffect, useState, useTransition, useCallback } from "react";
import Link from "next/link";
import { format } from "date-fns";
import { AppShell } from "@/components/layout/app-shell";
import { StatusBadge } from "@/components/ui/status-badge";
import { ReasonBadge } from "@/components/ui/reason-badge";
import {
  Search,
  Filter,
  ArrowUpDown,
  RotateCcw,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  Plus,
  MessageSquare,
} from "lucide-react";
import { RequestStatus, ReturnReason } from "@prisma/client";

interface ReturnRequestItem {
  id: string;
  reference: string;
  orderId: string;
  itemName: string;
  quantity: number;
  reason: ReturnReason;
  status: RequestStatus;
  createdAt: string;
  customer: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
  };
  _count?: {
    notes: number;
  };
}

interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export default function RequestsPage() {
  return (
    <React.Suspense fallback={<div className="p-12 text-center text-zinc-400 text-sm">Loading requests...</div>}>
      <RequestsContent />
    </React.Suspense>
  );
}

function RequestsContent() {
  // Query state
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [status, setStatus] = useState<string>("");
  const [reason, setReason] = useState<string>("");
  const [sort, setSort] = useState<string>("createdAt");
  const [order, setOrder] = useState<string>("desc");
  const [page, setPage] = useState<number>(1);
  const [limit, setLimit] = useState<number>(10);

  // Response state
  const [requests, setRequests] = useState<ReturnRequestItem[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Debounce search input by 375ms
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1); // reset to page 1 on new search term
    }, 375);
    return () => clearTimeout(timer);
  }, [search]);

  // Fetch from server
  const fetchRequests = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const params = new URLSearchParams();
      if (debouncedSearch.trim()) params.set("q", debouncedSearch.trim());
      if (status) params.set("status", status);
      if (reason) params.set("reason", reason);
      params.set("sort", sort);
      params.set("order", order);
      params.set("page", page.toString());
      params.set("limit", limit.toString());

      const res = await fetch(`/api/requests?${params.toString()}`);
      const json = await res.json();

      if (!res.ok || !json.success) {
        throw new Error(json.error?.message || "Failed to fetch return requests");
      }

      setRequests(json.data.items);
      setPagination({
        page: json.data.page,
        limit: json.data.limit,
        total: json.data.total,
        totalPages: json.data.totalPages,
      });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, status, reason, sort, order, page, limit]);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  const handleResetFilters = () => {
    setSearch("");
    setDebouncedSearch("");
    setStatus("");
    setReason("");
    setSort("createdAt");
    setOrder("desc");
    setPage(1);
  };

  const hasActiveFilters = Boolean(
    debouncedSearch || status || reason || sort !== "createdAt" || order !== "desc"
  );

  return (
    <AppShell
      title="Return Requests"
      description="Manage, triage, and execute resolutions for store returns"
    >
      <div className="space-y-6">
        {/* Top Controls Card: Search & Filters */}
        <div className="bg-white border border-zinc-200/80 rounded-2xl p-5 shadow-xs space-y-4">
          <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
            {/* Search Input (Debounced 375ms) */}
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by customer, order ID, or reference (e.g. RET-2026-0001)..."
                className="w-full pl-10 pr-4 py-2.5 bg-zinc-50 border border-zinc-200/80 rounded-xl text-sm placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-yellow-400 focus:bg-white transition-all"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-zinc-400 hover:text-zinc-700 bg-zinc-100 px-1.5 py-0.5 rounded"
                >
                  Clear
                </button>
              )}
            </div>

            {/* Quick Action */}
            <Link
              href="/requests/new"
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-yellow-400 hover:bg-yellow-500 text-zinc-950 font-semibold text-sm shadow-xs transition-colors shrink-0"
            >
              <Plus className="h-4 w-4 stroke-[2.5]" />
              <span>Raise Request</span>
            </Link>
          </div>

          {/* Filters and Sorting Row */}
          <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-zinc-100">
            {/* Status Filter */}
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-zinc-500">Status:</span>
              <select
                value={status}
                onChange={(e) => {
                  setStatus(e.target.value);
                  setPage(1);
                }}
                className="bg-zinc-50 border border-zinc-200/80 rounded-lg text-xs font-medium py-1.5 px-3 focus:outline-none focus:ring-2 focus:ring-yellow-400"
              >
                <option value="">All Statuses</option>
                <option value="OPEN">Open</option>
                <option value="IN_REVIEW">In Review</option>
                <option value="APPROVED">Approved</option>
                <option value="REJECTED">Rejected</option>
                <option value="COMPLETED">Completed</option>
              </select>
            </div>

            {/* Reason Filter */}
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-zinc-500">Reason:</span>
              <select
                value={reason}
                onChange={(e) => {
                  setReason(e.target.value);
                  setPage(1);
                }}
                className="bg-zinc-50 border border-zinc-200/80 rounded-lg text-xs font-medium py-1.5 px-3 focus:outline-none focus:ring-2 focus:ring-yellow-400"
              >
                <option value="">All Reasons</option>
                <option value="DAMAGED">Damaged</option>
                <option value="WRONG_ITEM">Wrong Item</option>
                <option value="SIZE_ISSUE">Size Issue</option>
                <option value="NOT_AS_DESCRIBED">Not As Described</option>
                <option value="CHANGED_MIND">Changed Mind</option>
              </select>
            </div>

            {/* Sort Field */}
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-zinc-500">Sort:</span>
              <select
                value={sort}
                onChange={(e) => {
                  setSort(e.target.value);
                  setPage(1);
                }}
                className="bg-zinc-50 border border-zinc-200/80 rounded-lg text-xs font-medium py-1.5 px-3 focus:outline-none focus:ring-2 focus:ring-yellow-400"
              >
                <option value="createdAt">Created Date</option>
                <option value="reference">Reference</option>
                <option value="customer">Customer Name</option>
                <option value="orderId">Order ID</option>
              </select>
            </div>

            {/* Order (ASC/DESC) */}
            <select
              value={order}
              onChange={(e) => {
                setOrder(e.target.value);
                setPage(1);
              }}
              className="bg-zinc-50 border border-zinc-200/80 rounded-lg text-xs font-medium py-1.5 px-3 focus:outline-none focus:ring-2 focus:ring-yellow-400"
            >
              <option value="desc">Newest First (Desc)</option>
              <option value="asc">Oldest First (Asc)</option>
            </select>

            {/* Reset Filters Button */}
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-600 hover:text-zinc-950 bg-zinc-100 hover:bg-zinc-200 px-3 py-1.5 rounded-lg transition-colors ml-auto"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Reset Filters</span>
              </button>
            )}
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
              onClick={fetchRequests}
              className="text-xs font-semibold underline hover:no-underline"
            >
              Retry
            </button>
          </div>
        )}

        {/* Table Container */}
        <div className="bg-white border border-zinc-200/80 rounded-2xl overflow-hidden shadow-xs">
          {/* Desktop Table View */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-zinc-50 text-zinc-500 font-semibold text-xs border-b border-zinc-200/80">
                <tr>
                  <th className="py-3.5 px-6">Reference</th>
                  <th className="py-3.5 px-6">Customer</th>
                  <th className="py-3.5 px-6">Order</th>
                  <th className="py-3.5 px-6">Item</th>
                  <th className="py-3.5 px-6">Reason</th>
                  <th className="py-3.5 px-6">Status</th>
                  <th className="py-3.5 px-6">Created</th>
                  <th className="py-3.5 px-6 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 text-zinc-800">
                {loading ? (
                  Array.from({ length: limit }).map((_, idx) => (
                    <tr key={idx} className="animate-pulse">
                      <td colSpan={8} className="py-4 px-6">
                        <div className="h-4 bg-zinc-100 rounded w-full" />
                      </td>
                    </tr>
                  ))
                ) : requests.length > 0 ? (
                  requests.map((req) => (
                    <tr key={req.id} className="hover:bg-zinc-50/70 transition-colors">
                      <td className="py-3.5 px-6 font-mono font-bold text-xs text-zinc-900">
                        {req.reference}
                      </td>
                      <td className="py-3.5 px-6">
                        <div className="font-semibold text-zinc-900">{req.customer.name}</div>
                        <div className="text-xs text-zinc-500">{req.customer.email}</div>
                      </td>
                      <td className="py-3.5 px-6 font-mono text-xs text-zinc-600">
                        {req.orderId}
                      </td>
                      <td className="py-3.5 px-6 text-zinc-900 font-medium max-w-xs truncate">
                        {req.itemName}
                        {req.quantity > 1 ? (
                          <span className="text-zinc-500 text-xs ml-1 font-normal">
                            (x{req.quantity})
                          </span>
                        ) : null}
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
                        <div className="inline-flex items-center gap-2">
                          {req._count?.notes && req._count.notes > 0 ? (
                            <span className="inline-flex items-center gap-1 text-[11px] text-zinc-400 font-medium">
                              <MessageSquare className="h-3 w-3" />
                              {req._count.notes}
                            </span>
                          ) : null}
                          <Link
                            href={`/requests/${req.id}`}
                            className="inline-flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-lg bg-zinc-100 hover:bg-yellow-400 hover:text-zinc-950 text-zinc-700 transition-colors"
                          >
                            <span>View</span>
                            <ArrowRight className="h-3 w-3" />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={8} className="py-16 text-center">
                      <div className="max-w-sm mx-auto space-y-3">
                        <div className="h-10 w-10 mx-auto rounded-full bg-zinc-100 flex items-center justify-center text-zinc-400">
                          <Filter className="h-5 w-5" />
                        </div>
                        <h4 className="font-bold text-zinc-900">No matching requests found</h4>
                        <p className="text-xs text-zinc-500">
                          Try adjusting your search criteria or resetting the active filters.
                        </p>
                        {hasActiveFilters && (
                          <button
                            type="button"
                            onClick={handleResetFilters}
                            className="px-3.5 py-1.5 rounded-lg bg-yellow-400 text-zinc-950 text-xs font-semibold"
                          >
                            Reset All Filters
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Mobile Card List (<768px, specifically optimized for 375px) */}
          <div className="md:hidden divide-y divide-zinc-100">
            {loading ? (
              <div className="p-4 space-y-3">
                <div className="h-24 bg-zinc-100 rounded-xl animate-pulse" />
                <div className="h-24 bg-zinc-100 rounded-xl animate-pulse" />
              </div>
            ) : requests.length > 0 ? (
              requests.map((req) => (
                <div key={req.id} className="p-4 space-y-3 hover:bg-zinc-50/70 transition-colors">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-xs text-zinc-900 bg-zinc-100 px-2 py-0.5 rounded">
                      {req.reference}
                    </span>
                    <StatusBadge status={req.status} size="sm" />
                  </div>

                  <div>
                    <h4 className="font-semibold text-sm text-zinc-900">{req.customer.name}</h4>
                    <p className="text-xs text-zinc-500">{req.customer.email}</p>
                  </div>

                  <div className="bg-zinc-50 rounded-lg p-2.5 text-xs space-y-1">
                    <div className="flex items-center justify-between text-zinc-600">
                      <span>Order: <strong className="font-mono text-zinc-900">{req.orderId}</strong></span>
                      <span>Qty: <strong className="text-zinc-900">{req.quantity}</strong></span>
                    </div>
                    <p className="font-medium text-zinc-900 truncate">{req.itemName}</p>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <ReasonBadge reason={req.reason} />
                    <Link
                      href={`/requests/${req.id}`}
                      className="inline-flex items-center gap-1 text-xs font-bold px-3 py-1.5 rounded-lg bg-yellow-400 text-zinc-950"
                    >
                      <span>Work Request</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              ))
            ) : (
              <div className="py-12 px-4 text-center space-y-3">
                <p className="text-xs text-zinc-500">No return requests match your search.</p>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="px-3 py-1.5 rounded-lg bg-yellow-400 text-zinc-950 text-xs font-semibold"
                  >
                    Reset Filters
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Pagination Footer */}
          <div className="p-4 sm:px-6 border-t border-zinc-100 bg-zinc-50/60 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-600 font-medium">
            <div className="flex items-center gap-4">
              <span>
                Showing{" "}
                <strong className="text-zinc-900 font-bold">
                  {pagination.total > 0 ? (page - 1) * limit + 1 : 0}
                </strong>{" "}
                to{" "}
                <strong className="text-zinc-900 font-bold">
                  {Math.min(page * limit, pagination.total)}
                </strong>{" "}
                of <strong className="text-zinc-900 font-bold">{pagination.total}</strong> results
              </span>

              {/* Rows Per Page */}
              <div className="flex items-center gap-1.5">
                <span>Rows:</span>
                <select
                  value={limit}
                  onChange={(e) => {
                    setLimit(Number(e.target.value));
                    setPage(1);
                  }}
                  className="bg-white border border-zinc-200 rounded px-2 py-1 text-xs focus:ring-1 focus:ring-yellow-400"
                >
                  <option value={10}>10</option>
                  <option value={20}>20</option>
                  <option value={50}>50</option>
                </select>
              </div>
            </div>

            {/* Page Buttons */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1 || loading}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-100 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-semibold transition-colors"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                <span>Previous</span>
              </button>

              <span className="px-2">
                Page <strong className="text-zinc-900 font-bold">{page}</strong> of{" "}
                <strong className="text-zinc-900 font-bold">{pagination.totalPages}</strong>
              </span>

              <button
                type="button"
                onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                disabled={page >= pagination.totalPages || loading}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-100 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-semibold transition-colors"
              >
                <span>Next</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}

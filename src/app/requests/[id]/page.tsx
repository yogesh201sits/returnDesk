"use client";

import React, { useEffect, useState, use } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { format } from "date-fns";
import { toast } from "sonner";
import { AppShell } from "@/components/layout/app-shell";
import { StatusBadge } from "@/components/ui/status-badge";
import { ReasonBadge } from "@/components/ui/reason-badge";
import { ResolutionBadge } from "@/components/ui/resolution-badge";
import { RequestStatus, ReturnReason, Resolution } from "@prisma/client";
import {
  ArrowLeft,
  User,
  Package,
  RotateCcw,
  CheckCircle2,
  XCircle,
  Clock,
  Send,
  MessageSquare,
  History,
  Lock,
  Trash2,
  Edit3,
  Copy,
  AlertCircle,
  Loader2,
  ShieldAlert,
} from "lucide-react";

interface RequestDetail {
  id: string;
  reference: string;
  orderId: string;
  itemName: string;
  quantity: number;
  reason: ReturnReason;
  status: RequestStatus;
  resolution: Resolution | null;
  refundAmount: string | number | null;
  description: string | null;
  createdAt: string;
  updatedAt: string;
  customer: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
  };
  notes: Array<{
    id: string;
    authorName: string;
    content: string;
    createdAt: string;
  }>;
  events: Array<{
    id: string;
    eventType: string;
    metadata: Record<string, unknown> | null;
    createdAt: string;
  }>;
}

export default function RequestDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <React.Suspense fallback={<div className="p-12 text-center text-zinc-400 text-sm">Loading request details...</div>}>
      <RequestDetailsContent params={params} />
    </React.Suspense>
  );
}

function RequestDetailsContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();

  const [request, setRequest] = useState<RequestDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Note form state
  const [noteContent, setNoteContent] = useState("");
  const [submittingNote, setSubmittingNote] = useState(false);

  // Workflow Dialog States
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [resolutionChoice, setResolutionChoice] = useState<Resolution>(Resolution.REFUND);
  const [refundAmountInput, setRefundAmountInput] = useState<string>("");
  const [approvalDecisionNote, setApprovalDecisionNote] = useState("");

  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectionDecisionNote, setRejectionDecisionNote] = useState("");

  const [showRemoveModal, setShowRemoveModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);

  // Edit details state
  const [editItemName, setEditItemName] = useState("");
  const [editQuantity, setEditQuantity] = useState(1);
  const [editReason, setEditReason] = useState<ReturnReason>(ReturnReason.DAMAGED);
  const [editDescription, setEditDescription] = useState("");

  const [actionLoading, setActionLoading] = useState(false);

  // Fetch single request
  const fetchRequest = async () => {
    try {
      setLoading(true);
      setError(null);

      const res = await fetch(`/api/requests/${id}`);
      const json = await res.json();

      if (!res.ok || !json.success) {
        throw new Error(json.error?.message || "Failed to load request");
      }

      setRequest(json.data);
      // Pre-fill edit fields
      setEditItemName(json.data.itemName);
      setEditQuantity(json.data.quantity);
      setEditReason(json.data.reason);
      setEditDescription(json.data.description || "");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load request");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequest();
  }, [id]);

  // Handle Status Transition
  const executeTransition = async (payload: {
    targetStatus: RequestStatus;
    resolution?: Resolution;
    refundAmount?: number;
    decisionNote?: string;
  }) => {
    try {
      setActionLoading(true);
      const res = await fetch(`/api/requests/${id}/transition`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error?.message || "Status transition refused by server");
      }

      toast.success("Lifecycle Transition Recorded", {
        description: `Request is now ${json.data.status}`,
      });

      // Close modals
      setShowApproveModal(false);
      setShowRejectModal(false);
      setApprovalDecisionNote("");
      setRejectionDecisionNote("");
      setRefundAmountInput("");

      fetchRequest();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "An error occurred";
      toast.error("Transition Refused", { description: msg });
    } finally {
      setActionLoading(false);
    }
  };

  // Handle Add Note (Append-Only)
  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteContent.trim()) return;

    try {
      setSubmittingNote(true);
      const res = await fetch(`/api/requests/${id}/notes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: noteContent.trim(), authorName: "Support Agent" }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error?.message || "Failed to record note");
      }

      toast.success("Note Appended to Request Log");
      setNoteContent("");
      fetchRequest();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to add note";
      toast.error("Note Rejected", { description: msg });
    } finally {
      setSubmittingNote(false);
    }
  };

  // Handle Soft-Delete / Removal (Rule 5)
  const handleRemove = async () => {
    try {
      setActionLoading(true);
      const res = await fetch(`/api/requests/${id}`, {
        method: "DELETE",
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error?.message || "Server refused removal");
      }

      toast.success("Request Removed From Desk", {
        description: "Soft-deleted record preserved in audit database.",
      });

      router.push("/requests");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Removal failed";
      toast.error("Removal Refused", { description: msg });
    } finally {
      setActionLoading(false);
      setShowRemoveModal(false);
    }
  };

  // Handle Edit Details (Rule 4)
  const handleUpdateDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setActionLoading(true);
      const res = await fetch(`/api/requests/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          itemName: editItemName.trim(),
          quantity: editQuantity,
          reason: editReason,
          description: editDescription.trim() || null,
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error?.message || "Failed to update details");
      }

      toast.success("Details Updated");
      setShowEditModal(false);
      fetchRequest();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Update failed";
      toast.error("Update Refused", { description: msg });
    } finally {
      setActionLoading(false);
    }
  };

  const copyReference = () => {
    if (request?.reference) {
      navigator.clipboard.writeText(request.reference);
      toast.info("Reference copied to clipboard");
    }
  };

  if (loading) {
    return (
      <AppShell title="Loading Request...">
        <div className="py-24 flex flex-col items-center justify-center gap-3 text-zinc-500">
          <Loader2 className="h-8 w-8 animate-spin text-yellow-500" />
          <p className="text-sm font-medium">Fetching request record from database...</p>
        </div>
      </AppShell>
    );
  }

  if (error || !request) {
    return (
      <AppShell title="Request Not Found">
        <div className="max-w-md mx-auto py-16 text-center space-y-4">
          <div className="h-12 w-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
            <AlertCircle className="h-6 w-6" />
          </div>
          <h2 className="text-lg font-bold text-zinc-900">Request Inaccessible</h2>
          <p className="text-xs text-zinc-500 leading-relaxed">
            {error || "This request either does not exist or has been removed from the desk."}
          </p>
          <Link
            href="/requests"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-yellow-400 text-zinc-950 text-xs font-bold"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Return to All Requests</span>
          </Link>
        </div>
      </AppShell>
    );
  }

  const isDecided =
    request.status === RequestStatus.APPROVED ||
    request.status === RequestStatus.REJECTED ||
    request.status === RequestStatus.COMPLETED;

  const isFinalState =
    request.status === RequestStatus.REJECTED ||
    request.status === RequestStatus.COMPLETED;

  const canEdit = !isDecided;
  const canRemove = request.status === RequestStatus.OPEN || request.status === RequestStatus.REJECTED;

  return (
    <AppShell
      title={`Request ${request.reference}`}
      description="Inspect ticket details, execute lifecycle actions, and view audit trail"
    >
      <div className="space-y-6">
        {/* Navigation & Header Bar */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-2 border-b border-zinc-200/80">
          <Link
            href="/requests"
            className="inline-flex items-center gap-2 text-xs font-semibold text-zinc-500 hover:text-zinc-900 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to All Requests</span>
          </Link>

          <div className="flex items-center gap-2">
            {canEdit && (
              <button
                type="button"
                onClick={() => setShowEditModal(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-700 text-xs font-semibold shadow-2xs transition-colors"
              >
                <Edit3 className="h-3.5 w-3.5" />
                <span>Edit Details</span>
              </button>
            )}

            {canRemove && (
              <button
                type="button"
                onClick={() => setShowRemoveModal(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-200 bg-white hover:bg-rose-50 text-rose-700 text-xs font-semibold shadow-2xs transition-colors"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Remove Desk Record</span>
              </button>
            )}
          </div>
        </div>

        {/* Two-Column Responsive Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column (8 cols): Request Information */}
          <div className="lg:col-span-8 space-y-6">
            {/* Main Information Card */}
            <div className="bg-white border border-zinc-200/80 rounded-2xl p-6 shadow-xs space-y-6">
              {/* Reference Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-zinc-100">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xl font-extrabold text-zinc-900 tracking-tight">
                    {request.reference}
                  </span>
                  <button
                    onClick={copyReference}
                    title="Copy Reference"
                    className="p-1 text-zinc-400 hover:text-zinc-800 rounded transition-colors"
                  >
                    <Copy className="h-4 w-4" />
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={request.status} size="lg" />
                  {request.resolution && (
                    <ResolutionBadge
                      resolution={request.resolution}
                      refundAmount={request.refundAmount}
                    />
                  )}
                </div>
              </div>

              {/* Customer Section */}
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-zinc-400 uppercase tracking-wider">
                  <User className="h-3.5 w-3.5" />
                  <span>Customer Profile</span>
                </div>
                <div className="bg-zinc-50/70 border border-zinc-100 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div>
                    <span className="text-zinc-400 block">Name</span>
                    <strong className="text-sm font-bold text-zinc-900 mt-0.5 block">
                      {request.customer.name}
                    </strong>
                  </div>
                  <div>
                    <span className="text-zinc-400 block">Email</span>
                    <span className="text-zinc-800 font-medium mt-0.5 block truncate">
                      {request.customer.email}
                    </span>
                  </div>
                  <div>
                    <span className="text-zinc-400 block">Phone</span>
                    <span className="text-zinc-800 font-medium mt-0.5 block">
                      {request.customer.phone || "Not provided"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Order & Return Item Section */}
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-zinc-400 uppercase tracking-wider">
                  <Package className="h-3.5 w-3.5" />
                  <span>Order & Return Item</span>
                </div>
                <div className="bg-zinc-50/70 border border-zinc-100 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div>
                    <span className="text-zinc-400 block">Order Identifier</span>
                    <strong className="font-mono text-sm font-bold text-zinc-900 mt-0.5 block">
                      {request.orderId}
                    </strong>
                  </div>
                  <div>
                    <span className="text-zinc-400 block">Item Name</span>
                    <strong className="text-sm font-bold text-zinc-900 mt-0.5 block">
                      {request.itemName}
                    </strong>
                  </div>
                  <div>
                    <span className="text-zinc-400 block">Quantity</span>
                    <strong className="text-sm font-bold text-zinc-900 mt-0.5 block">
                      {request.quantity} {request.quantity > 1 ? "units" : "unit"}
                    </strong>
                  </div>
                </div>
              </div>

              {/* Reason & Customer Statement */}
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-zinc-400 uppercase tracking-wider">
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Return Reason & Description</span>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-zinc-500">Reason Category:</span>
                    <ReasonBadge reason={request.reason} />
                  </div>
                  <div className="p-3.5 bg-zinc-50 rounded-xl border border-zinc-100 text-xs text-zinc-800 leading-relaxed">
                    {request.description ? (
                      <p className="italic">"{request.description}"</p>
                    ) : (
                      <span className="text-zinc-400">No additional customer description provided.</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Timestamps */}
              <div className="pt-2 border-t border-zinc-100 flex items-center justify-between text-[11px] text-zinc-400">
                <span>Created: {format(new Date(request.createdAt), "PPP 'at' p")}</span>
                <span>Last Updated: {format(new Date(request.updatedAt), "PPP 'at' p")}</span>
              </div>
            </div>

            {/* Bottom: Append-Only Notes & Activity Log */}
            <div className="bg-white border border-zinc-200/80 rounded-2xl p-6 shadow-xs space-y-6">
              <div className="flex items-center justify-between pb-3 border-b border-zinc-100">
                <div className="flex items-center gap-2">
                  <MessageSquare className="h-4 w-4 text-zinc-700" />
                  <h3 className="text-sm font-bold text-zinc-900">Activity & Support Notes</h3>
                </div>
                <span className="text-xs text-zinc-400 font-medium">
                  {request.notes.length} {request.notes.length === 1 ? "note" : "notes"} recorded
                </span>
              </div>

              {/* Chronological Notes Feed */}
              <div className="space-y-3">
                {request.notes.length > 0 ? (
                  request.notes.map((note) => (
                    <div
                      key={note.id}
                      className="p-3.5 bg-zinc-50/70 border border-zinc-100 rounded-xl text-xs space-y-1.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-zinc-900">{note.authorName}</span>
                        <span className="text-[11px] text-zinc-400">
                          {format(new Date(note.createdAt), "MMM d, yyyy • h:mm a")}
                        </span>
                      </div>
                      <p className="text-zinc-800 leading-relaxed whitespace-pre-wrap">{note.content}</p>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-zinc-400 italic py-2">
                    No notes recorded yet. Support agents can leave append-only commentary below.
                  </p>
                )}
              </div>

              {/* Append-Only Add Note Form */}
              <form onSubmit={handleAddNote} className="space-y-3 pt-3 border-t border-zinc-100">
                <label className="text-xs font-semibold text-zinc-700 block">
                  Add Support Note <span className="text-zinc-400 font-normal">(Append-only, permanent)</span>
                </label>
                <textarea
                  rows={2}
                  value={noteContent}
                  onChange={(e) => setNoteContent(e.target.value)}
                  placeholder="Record customer communications, warranty checks, inspection findings..."
                  className="w-full px-3.5 py-2 rounded-xl border border-zinc-200 text-xs focus:outline-none focus:ring-2 focus:ring-yellow-400 bg-zinc-50/50 focus:bg-white resize-none"
                />
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={submittingNote || !noteContent.trim()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 disabled:opacity-40 text-white font-semibold text-xs shadow-xs transition-colors"
                  >
                    {submittingNote ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Send className="h-3.5 w-3.5" />
                    )}
                    <span>Add Note</span>
                  </button>
                </div>
              </form>
            </div>
          </div>

          {/* Right Column (4 cols): Lifecycle Actions & Decision Panel */}
          <div className="lg:col-span-4 space-y-6">
            {/* Workflow Action Box */}
            <div className="bg-white border border-zinc-200/80 rounded-2xl p-6 shadow-xs space-y-5">
              <div>
                <h3 className="text-sm font-bold text-zinc-900">Desk Decision Panel</h3>
                <p className="text-xs text-zinc-500 mt-0.5">Permitted lifecycle actions for this state</p>
              </div>

              <div className="p-4 rounded-xl bg-zinc-50 border border-zinc-100 space-y-2">
                <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider block">
                  Current Status
                </span>
                <StatusBadge status={request.status} size="lg" />
              </div>

              {/* Available Legal Actions */}
              <div className="space-y-3">
                <span className="text-xs font-bold text-zinc-700 block">Available Actions:</span>

                {/* State: OPEN -> Can move to IN_REVIEW */}
                {request.status === RequestStatus.OPEN && (
                  <button
                    type="button"
                    onClick={() => executeTransition({ targetStatus: RequestStatus.IN_REVIEW })}
                    disabled={actionLoading}
                    className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-sky-500 hover:bg-sky-600 text-white font-bold text-xs shadow-xs transition-colors"
                  >
                    {actionLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Clock className="h-4 w-4" />}
                    <span>Start Review (In Review)</span>
                  </button>
                )}

                {/* State: IN_REVIEW -> Can APPROVE or REJECT */}
                {request.status === RequestStatus.IN_REVIEW && (
                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() => setShowApproveModal(true)}
                      disabled={actionLoading}
                      className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition-colors"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Approve Request...</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowRejectModal(true)}
                      disabled={actionLoading}
                      className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-xs transition-colors"
                    >
                      <XCircle className="h-4 w-4" />
                      <span>Reject Request...</span>
                    </button>
                  </div>
                )}

                {/* State: APPROVED -> Can move to COMPLETED */}
                {request.status === RequestStatus.APPROVED && (
                  <button
                    type="button"
                    onClick={() => executeTransition({ targetStatus: RequestStatus.COMPLETED })}
                    disabled={actionLoading}
                    className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white font-bold text-xs shadow-xs transition-colors"
                  >
                    {actionLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                    <span>Mark as Completed</span>
                  </button>
                )}

                {/* State: Final States */}
                {isFinalState && (
                  <div className="p-3 bg-zinc-50 border border-zinc-200/60 rounded-xl text-xs text-zinc-500 flex items-center gap-2">
                    <Lock className="h-4 w-4 text-zinc-400 shrink-0" />
                    <span>This request is in a final state ({request.status}). No further status transitions are permitted.</span>
                  </div>
                )}
              </div>

              {/* Rule 4 Lock Warning */}
              {isDecided && (
                <div className="p-3 bg-amber-50/70 border border-amber-200 rounded-xl text-xs text-amber-900 flex items-start gap-2">
                  <ShieldAlert className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                  <span>Details are permanently locked once decided (Rule 4). Notes can still be added.</span>
                </div>
              )}
            </div>

            {/* Audit Events Trail Accordion */}
            <div className="bg-white border border-zinc-200/80 rounded-2xl p-6 shadow-xs space-y-4">
              <div className="flex items-center gap-2">
                <History className="h-4 w-4 text-zinc-700" />
                <h3 className="text-sm font-bold text-zinc-900">System Audit Trail</h3>
              </div>

              <div className="space-y-3 relative pl-4 border-l-2 border-zinc-100 text-xs">
                {request.events.map((evt) => (
                  <div key={evt.id} className="relative space-y-1">
                    <span className="absolute -left-[21px] top-1.5 h-2 w-2 rounded-full bg-zinc-400" />
                    <strong className="font-semibold text-zinc-800 block">
                      {evt.eventType.replace(/_/g, " ")}
                    </strong>
                    <span className="text-[11px] text-zinc-400 block">
                      {format(new Date(evt.createdAt), "MMM d, h:mm a")}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* MODAL 1: Approval Dialog (Resolution & Refund Amount) */}
      {showApproveModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/50 backdrop-blur-2xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-zinc-100 space-y-5">
            <div>
              <h3 className="text-base font-bold text-zinc-900">Approve Return Request</h3>
              <p className="text-xs text-zinc-500 mt-1">
                Select resolution type and specify refund amount if applicable (Rule 2).
              </p>
            </div>

            <div className="space-y-4 text-xs">
              {/* Resolution Radio selection */}
              <div className="space-y-2">
                <label className="font-bold text-zinc-700 block">Resolution Type *</label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: Resolution.REFUND, label: "Refund" },
                    { id: Resolution.REPLACEMENT, label: "Replacement" },
                    { id: Resolution.STORE_CREDIT, label: "Store Credit" },
                  ].map((res) => (
                    <button
                      key={res.id}
                      type="button"
                      onClick={() => setResolutionChoice(res.id)}
                      className={`py-2 px-3 rounded-xl border text-center font-semibold transition-all ${
                        resolutionChoice === res.id
                          ? "bg-yellow-400 text-zinc-950 border-yellow-500 shadow-2xs"
                          : "border-zinc-200 text-zinc-700 hover:bg-zinc-50"
                      }`}
                    >
                      {res.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Conditional Refund Amount (Required ONLY for REFUND) */}
              {resolutionChoice === Resolution.REFUND ? (
                <div className="space-y-1.5 p-3.5 bg-emerald-50/60 border border-emerald-200 rounded-xl">
                  <label className="font-bold text-emerald-900 block">
                    Refund Amount ($) * <span className="font-normal text-emerald-700">(Must be &gt; 0)</span>
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={refundAmountInput}
                    onChange={(e) => setRefundAmountInput(e.target.value)}
                    placeholder="e.g. 149.99"
                    className="w-full px-3 py-2 bg-white border border-emerald-300 rounded-lg text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              ) : (
                <div className="p-3 bg-zinc-50 border border-zinc-200 rounded-xl text-zinc-500">
                  <span>Refund amount will be recorded as null for {resolutionChoice.toLowerCase()} (Rule 2).</span>
                </div>
              )}

              {/* Decision Note */}
              <div className="space-y-1.5">
                <label className="font-bold text-zinc-700 block">Approval Commentary (Optional)</label>
                <textarea
                  rows={2}
                  value={approvalDecisionNote}
                  onChange={(e) => setApprovalDecisionNote(e.target.value)}
                  placeholder="Notes explaining approval justification..."
                  className="w-full px-3 py-2 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-yellow-400 resize-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowApproveModal(false)}
                className="px-4 py-2 text-xs font-semibold text-zinc-600 hover:text-zinc-950"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={actionLoading || (resolutionChoice === Resolution.REFUND && (!refundAmountInput || Number(refundAmountInput) <= 0))}
                onClick={() =>
                  executeTransition({
                    targetStatus: RequestStatus.APPROVED,
                    resolution: resolutionChoice,
                    refundAmount: resolutionChoice === Resolution.REFUND ? Number(refundAmountInput) : undefined,
                    decisionNote: approvalDecisionNote.trim() || undefined,
                  })
                }
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white font-bold text-xs shadow-xs transition-colors"
              >
                Confirm Approval
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: Rejection Dialog (Decision Note) */}
      {showRejectModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/50 backdrop-blur-2xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-zinc-100 space-y-5">
            <div>
              <h3 className="text-base font-bold text-rose-700">Reject Return Request</h3>
              <p className="text-xs text-zinc-500 mt-1">
                Rejection is a final state. Once rejected, the request cannot be approved.
              </p>
            </div>

            <div className="space-y-1.5 text-xs">
              <label className="font-bold text-zinc-700 block">Reason for Rejection (Optional note)</label>
              <textarea
                rows={3}
                value={rejectionDecisionNote}
                onChange={(e) => setRejectionDecisionNote(e.target.value)}
                placeholder="Detail reason for refusal (e.g. hygiene seal broken, outside return window)..."
                className="w-full px-3 py-2 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-400 resize-none text-xs"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowRejectModal(false)}
                className="px-4 py-2 text-xs font-semibold text-zinc-600 hover:text-zinc-950"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={actionLoading}
                onClick={() =>
                  executeTransition({
                    targetStatus: RequestStatus.REJECTED,
                    decisionNote: rejectionDecisionNote.trim() || undefined,
                  })
                }
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-xs transition-colors"
              >
                Confirm Rejection
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: Remove / Soft Delete Dialog (Rule 5) */}
      {showRemoveModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/50 backdrop-blur-2xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-zinc-100 space-y-5">
            <div>
              <h3 className="text-base font-bold text-zinc-900">Remove Request from Desk</h3>
              <p className="text-xs text-zinc-500 mt-1">
                This will soft-delete request <strong className="font-mono text-zinc-900">{request.reference}</strong>.
                It will no longer appear on active lists or normal queries, but will remain safely archived in the audit database.
              </p>
            </div>

            <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900">
              Only requests in Open or Rejected status may be removed (Rule 5).
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowRemoveModal(false)}
                className="px-4 py-2 text-xs font-semibold text-zinc-600 hover:text-zinc-950"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={actionLoading}
                onClick={handleRemove}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-xs transition-colors"
              >
                Remove Request
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 4: Edit Details Dialog (Rule 4) */}
      {showEditModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/50 backdrop-blur-2xs">
          <form
            onSubmit={handleUpdateDetails}
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-zinc-100 space-y-4 text-xs"
          >
            <div>
              <h3 className="text-base font-bold text-zinc-900">Edit Return Request Details</h3>
              <p className="text-xs text-zinc-500 mt-1">
                Allowed only because request is currently in <strong>{request.status}</strong>.
              </p>
            </div>

            <div className="space-y-3">
              <div className="space-y-1">
                <label className="font-semibold text-zinc-700">Item Name</label>
                <input
                  type="text"
                  value={editItemName}
                  onChange={(e) => setEditItemName(e.target.value)}
                  className="w-full px-3 py-2 border border-zinc-200 rounded-lg focus:ring-2 focus:ring-yellow-400"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-zinc-700">Quantity</label>
                <input
                  type="number"
                  min="1"
                  value={editQuantity}
                  onChange={(e) => setEditQuantity(Number(e.target.value))}
                  className="w-full px-3 py-2 border border-zinc-200 rounded-lg focus:ring-2 focus:ring-yellow-400"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-zinc-700">Reason</label>
                <select
                  value={editReason}
                  onChange={(e) => setEditReason(e.target.value as ReturnReason)}
                  className="w-full px-3 py-2 border border-zinc-200 rounded-lg focus:ring-2 focus:ring-yellow-400"
                >
                  <option value={ReturnReason.DAMAGED}>Damaged</option>
                  <option value={ReturnReason.WRONG_ITEM}>Wrong Item</option>
                  <option value={ReturnReason.SIZE_ISSUE}>Size Issue</option>
                  <option value={ReturnReason.NOT_AS_DESCRIBED}>Not As Described</option>
                  <option value={ReturnReason.CHANGED_MIND}>Changed Mind</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-zinc-700">Customer Description</label>
                <textarea
                  rows={2}
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  className="w-full px-3 py-2 border border-zinc-200 rounded-lg focus:ring-2 focus:ring-yellow-400 resize-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-zinc-100">
              <button
                type="button"
                onClick={() => setShowEditModal(false)}
                className="px-4 py-2 font-semibold text-zinc-600 hover:text-zinc-950"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={actionLoading}
                className="px-4 py-2 rounded-xl bg-yellow-400 hover:bg-yellow-500 font-bold text-zinc-950 shadow-xs"
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}
    </AppShell>
  );
}

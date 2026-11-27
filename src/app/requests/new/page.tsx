"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { AppShell } from "@/components/layout/app-shell";
import {
  CreateRequestSchema,
  CreateRequestInput,
} from "@/lib/validations/request.schema";
import { ReturnReason } from "@prisma/client";
import {
  ArrowLeft,
  User,
  Package,
  RotateCcw,
  AlertCircle,
  CheckCircle2,
  Loader2,
} from "lucide-react";

export default function NewRequestPage() {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CreateRequestInput>({
    resolver: zodResolver(CreateRequestSchema),
    defaultValues: {
      quantity: 1,
      reason: ReturnReason.DAMAGED,
    },
  });

  const onSubmit = async (data: CreateRequestInput) => {
    try {
      setSubmitting(true);
      setServerError(null);

      const res = await fetch("/api/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      const json = await res.json();

      if (!res.ok || !json.success) {
        throw new Error(json.error?.message || "Failed to create return request");
      }

      toast.success("Return Request Created", {
        description: `Generated reference: ${json.data.reference}`,
      });

      router.push(`/requests/${json.data.id}`);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "An error occurred";
      setServerError(message);
      toast.error("Request Rejected by Server", { description: message });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell
      title="Create Return Request"
      description="Record a new customer return with automated reference allocation"
    >
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Navigation Breadcrumb */}
        <Link
          href="/requests"
          className="inline-flex items-center gap-2 text-xs font-semibold text-zinc-500 hover:text-zinc-900 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to All Requests</span>
        </Link>

        {/* Server Refusal Error Alert */}
        {serverError && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-bold">Server Refused Request</p>
              <p className="text-xs text-rose-700 leading-relaxed">{serverError}</p>
            </div>
          </div>
        )}

        {/* Form Container */}
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="bg-white border border-zinc-200/80 rounded-2xl shadow-xs divide-y divide-zinc-100 overflow-hidden"
        >
          {/* Section A: Customer Info */}
          <div className="p-6 sm:p-8 space-y-5">
            <div className="flex items-center gap-2.5 pb-2 border-b border-zinc-100">
              <div className="h-8 w-8 rounded-lg bg-zinc-100 flex items-center justify-center text-zinc-700">
                <User className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-zinc-900">Customer Information</h3>
                <p className="text-xs text-zinc-500">Contact details for communications & refunds</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Customer Name */}
              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-xs font-semibold text-zinc-700">
                  Full Customer Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  {...register("customerName")}
                  placeholder="e.g. Rahul Sharma"
                  className="w-full px-3.5 py-2 rounded-xl border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400 bg-zinc-50/50 focus:bg-white"
                />
                {errors.customerName && (
                  <p className="text-xs text-rose-600 font-medium">{errors.customerName.message}</p>
                )}
              </div>

              {/* Email */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-700">
                  Email Address <span className="text-rose-500">*</span>
                </label>
                <input
                  type="email"
                  {...register("email")}
                  placeholder="e.g. rahul@example.com"
                  className="w-full px-3.5 py-2 rounded-xl border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400 bg-zinc-50/50 focus:bg-white"
                />
                {errors.email && (
                  <p className="text-xs text-rose-600 font-medium">{errors.email.message}</p>
                )}
              </div>

              {/* Phone */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-700">Phone Number (Optional)</label>
                <input
                  type="tel"
                  {...register("phone")}
                  placeholder="e.g. +91 98765 43210"
                  className="w-full px-3.5 py-2 rounded-xl border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400 bg-zinc-50/50 focus:bg-white"
                />
              </div>
            </div>
          </div>

          {/* Section B: Order Information */}
          <div className="p-6 sm:p-8 space-y-5">
            <div className="flex items-center gap-2.5 pb-2 border-b border-zinc-100">
              <div className="h-8 w-8 rounded-lg bg-zinc-100 flex items-center justify-center text-zinc-700">
                <Package className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-zinc-900">Order & Item Details</h3>
                <p className="text-xs text-zinc-500">Specify order identifier, item, and unit quantity</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {/* Order ID */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-700">
                  Order ID <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  {...register("orderId")}
                  placeholder="e.g. ORD-1001"
                  className="w-full px-3.5 py-2 rounded-xl border border-zinc-200 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-yellow-400 bg-zinc-50/50 focus:bg-white"
                />
                {errors.orderId && (
                  <p className="text-xs text-rose-600 font-medium">{errors.orderId.message}</p>
                )}
              </div>

              {/* Item Name */}
              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-xs font-semibold text-zinc-700">
                  Item Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  {...register("itemName")}
                  placeholder="e.g. Nike Air Max 270 (Size 10)"
                  className="w-full px-3.5 py-2 rounded-xl border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400 bg-zinc-50/50 focus:bg-white"
                />
                {errors.itemName && (
                  <p className="text-xs text-rose-600 font-medium">{errors.itemName.message}</p>
                )}
              </div>

              {/* Quantity */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-700">
                  Quantity <span className="text-rose-500">*</span>
                </label>
                <input
                  type="number"
                  min="1"
                  {...register("quantity", { valueAsNumber: true })}
                  className="w-full px-3.5 py-2 rounded-xl border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400 bg-zinc-50/50 focus:bg-white"
                />
                {errors.quantity && (
                  <p className="text-xs text-rose-600 font-medium">{errors.quantity.message}</p>
                )}
              </div>
            </div>
          </div>

          {/* Section C: Return Details */}
          <div className="p-6 sm:p-8 space-y-5">
            <div className="flex items-center gap-2.5 pb-2 border-b border-zinc-100">
              <div className="h-8 w-8 rounded-lg bg-zinc-100 flex items-center justify-center text-zinc-700">
                <RotateCcw className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-zinc-900">Return Reason & Notes</h3>
                <p className="text-xs text-zinc-500">Customer reason and condition report</p>
              </div>
            </div>

            <div className="space-y-4">
              {/* Reason */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-700">
                  Return Reason <span className="text-rose-500">*</span>
                </label>
                <select
                  {...register("reason")}
                  className="w-full px-3.5 py-2 rounded-xl border border-zinc-200 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-yellow-400 bg-zinc-50/50 focus:bg-white"
                >
                  <option value={ReturnReason.DAMAGED}>Damaged</option>
                  <option value={ReturnReason.WRONG_ITEM}>Wrong Item</option>
                  <option value={ReturnReason.SIZE_ISSUE}>Size Issue</option>
                  <option value={ReturnReason.NOT_AS_DESCRIBED}>Not As Described</option>
                  <option value={ReturnReason.CHANGED_MIND}>Changed Mind</option>
                </select>
                {errors.reason && (
                  <p className="text-xs text-rose-600 font-medium">{errors.reason.message}</p>
                )}
              </div>

              {/* Description */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-700">Customer Description</label>
                <textarea
                  rows={3}
                  {...register("description")}
                  placeholder="Detail the issue reported by the customer (e.g. sole cracked on delivery, wrong size tag)..."
                  className="w-full px-3.5 py-2 rounded-xl border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400 bg-zinc-50/50 focus:bg-white resize-none"
                />
              </div>
            </div>
          </div>

          {/* Form Actions Footer */}
          <div className="p-6 bg-zinc-50/70 flex items-center justify-between gap-4">
            <Link
              href="/requests"
              className="px-4 py-2 text-sm font-medium text-zinc-600 hover:text-zinc-900"
            >
              Cancel
            </Link>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-yellow-400 hover:bg-yellow-500 disabled:opacity-50 text-zinc-950 font-bold text-sm shadow-xs transition-colors"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Allocating Reference...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Submit Return Request</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </AppShell>
  );
}

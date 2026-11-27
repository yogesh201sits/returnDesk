import React from "react";
import { Resolution } from "@prisma/client";

interface ResolutionBadgeProps {
  resolution?: Resolution | null;
  refundAmount?: number | string | null;
  className?: string;
}

const resolutionConfig: Record<Resolution, { label: string; bg: string; text: string; border: string }> = {
  REFUND: {
    label: "Refund",
    bg: "bg-emerald-50",
    text: "text-emerald-800",
    border: "border-emerald-300",
  },
  REPLACEMENT: {
    label: "Replacement",
    bg: "bg-blue-50",
    text: "text-blue-800",
    border: "border-blue-300",
  },
  STORE_CREDIT: {
    label: "Store Credit",
    bg: "bg-purple-50",
    text: "text-purple-800",
    border: "border-purple-300",
  },
};

export function ResolutionBadge({ resolution, refundAmount, className = "" }: ResolutionBadgeProps) {
  if (!resolution) return null;

  const config = resolutionConfig[resolution] || {
    label: resolution,
    bg: "bg-zinc-100",
    text: "text-zinc-800",
    border: "border-zinc-300",
  };

  const formattedAmount =
    resolution === "REFUND" && refundAmount
      ? ` • $${Number(refundAmount).toFixed(2)}`
      : "";

  return (
    <span
      className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border ${config.bg} ${config.text} ${config.border} ${className}`}
    >
      {config.label}
      {formattedAmount}
    </span>
  );
}

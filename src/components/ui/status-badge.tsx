import React from "react";
import { RequestStatus } from "@prisma/client";

interface StatusBadgeProps {
  status: RequestStatus;
  className?: string;
  size?: "sm" | "md" | "lg";
}

const statusConfig: Record<
  RequestStatus,
  { label: string; bg: string; text: string; border: string; dot: string }
> = {
  OPEN: {
    label: "Open",
    bg: "bg-amber-50",
    text: "text-amber-800",
    border: "border-amber-300",
    dot: "bg-amber-500",
  },
  IN_REVIEW: {
    label: "In Review",
    bg: "bg-sky-50",
    text: "text-sky-800",
    border: "border-sky-300",
    dot: "bg-sky-500",
  },
  APPROVED: {
    label: "Approved",
    bg: "bg-emerald-50",
    text: "text-emerald-800",
    border: "border-emerald-300",
    dot: "bg-emerald-500",
  },
  REJECTED: {
    label: "Rejected",
    bg: "bg-rose-50",
    text: "text-rose-800",
    border: "border-rose-300",
    dot: "bg-rose-500",
  },
  COMPLETED: {
    label: "Completed",
    bg: "bg-zinc-100",
    text: "text-zinc-700",
    border: "border-zinc-300",
    dot: "bg-zinc-500",
  },
};

export function StatusBadge({ status, className = "", size = "md" }: StatusBadgeProps) {
  const config = statusConfig[status] || {
    label: status,
    bg: "bg-zinc-100",
    text: "text-zinc-700",
    border: "border-zinc-200",
    dot: "bg-zinc-400",
  };

  const sizeClasses = {
    sm: "px-2 py-0.5 text-xs",
    md: "px-2.5 py-1 text-xs font-medium",
    lg: "px-3 py-1.5 text-sm font-medium",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border ${config.bg} ${config.text} ${config.border} ${sizeClasses[size]} ${className} tracking-wide transition-colors`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${config.dot}`} />
      {config.label}
    </span>
  );
}

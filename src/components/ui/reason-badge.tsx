import React from "react";
import { ReturnReason } from "@prisma/client";

interface ReasonBadgeProps {
  reason: ReturnReason;
  className?: string;
}

const reasonLabels: Record<ReturnReason, string> = {
  DAMAGED: "Damaged",
  WRONG_ITEM: "Wrong Item",
  SIZE_ISSUE: "Size Issue",
  NOT_AS_DESCRIBED: "Not As Described",
  CHANGED_MIND: "Changed Mind",
};

export function ReasonBadge({ reason, className = "" }: ReasonBadgeProps) {
  const label = reasonLabels[reason] || reason;
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-zinc-100 text-zinc-800 border border-zinc-200/80 ${className}`}
    >
      {label}
    </span>
  );
}

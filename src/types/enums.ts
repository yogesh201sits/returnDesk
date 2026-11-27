export const RequestStatus = {
  OPEN: "OPEN",
  IN_REVIEW: "IN_REVIEW",
  APPROVED: "APPROVED",
  REJECTED: "REJECTED",
  COMPLETED: "COMPLETED",
} as const;
export type RequestStatus = (typeof RequestStatus)[keyof typeof RequestStatus];

export const ReturnReason = {
  DAMAGED: "DAMAGED",
  WRONG_ITEM: "WRONG_ITEM",
  SIZE_ISSUE: "SIZE_ISSUE",
  NOT_AS_DESCRIBED: "NOT_AS_DESCRIBED",
  CHANGED_MIND: "CHANGED_MIND",
} as const;
export type ReturnReason = (typeof ReturnReason)[keyof typeof ReturnReason];

export const Resolution = {
  REFUND: "REFUND",
  REPLACEMENT: "REPLACEMENT",
  STORE_CREDIT: "STORE_CREDIT",
} as const;
export type Resolution = (typeof Resolution)[keyof typeof Resolution];

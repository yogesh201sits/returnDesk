import { RequestStatus, Resolution } from "@prisma/client";
import { AppError } from "../errors/app-error";

/**
 * Legal state transitions:
 * OPEN -> IN_REVIEW
 * IN_REVIEW -> APPROVED | REJECTED
 * APPROVED -> COMPLETED
 * REJECTED -> none (final)
 * COMPLETED -> none (final)
 */
export const LEGAL_STATUS_TRANSITIONS: Record<RequestStatus, RequestStatus[]> = {
  OPEN: [RequestStatus.IN_REVIEW],
  IN_REVIEW: [RequestStatus.APPROVED, RequestStatus.REJECTED],
  APPROVED: [RequestStatus.COMPLETED],
  REJECTED: [],
  COMPLETED: [],
};

/**
 * Statuses where customer and item details can still be edited.
 * Once decided (APPROVED, REJECTED, COMPLETED), details are permanently locked.
 */
export const EDITABLE_STATUSES: RequestStatus[] = [
  RequestStatus.OPEN,
  RequestStatus.IN_REVIEW,
];

/**
 * Statuses from which a request may be removed (soft-deleted) off the desk.
 * Only OPEN or REJECTED may be removed.
 */
export const REMOVABLE_STATUSES: RequestStatus[] = [
  RequestStatus.OPEN,
  RequestStatus.REJECTED,
];

export class RequestPolicy {
  /**
   * Rule 1: Enforce legal lifecycle transitions.
   */
  static validateStatusTransition(currentStatus: RequestStatus, targetStatus: RequestStatus): void {
    if (currentStatus === targetStatus) {
      throw new AppError(
        409,
        "INVALID_STATUS_TRANSITION",
        `Request is already in status '${currentStatus}'.`
      );
    }

    const legalTargets = LEGAL_STATUS_TRANSITIONS[currentStatus];
    if (!legalTargets || !legalTargets.includes(targetStatus)) {
      const allowedStr = legalTargets && legalTargets.length > 0
        ? legalTargets.join(", ")
        : "None (this is a final state)";

      throw new AppError(
        409,
        "INVALID_STATUS_TRANSITION",
        `Cannot transition request from '${currentStatus}' to '${targetStatus}'. Allowed transitions from '${currentStatus}': ${allowedStr}.`
      );
    }
  }

  /**
   * Rule 2: Approval requires resolution & refund amount rules.
   * - A request cannot become Approved without a resolution of Refund, Replacement, or Store Credit.
   * - If resolution is Refund, refundAmount > 0 is required.
   * - If resolution is NOT Refund, no refund amount may be recorded.
   */
  static validateApprovalResolution(
    targetStatus: RequestStatus,
    resolution?: Resolution | null,
    refundAmount?: number | string | null
  ): void {
    if (targetStatus === RequestStatus.APPROVED) {
      if (!resolution) {
        throw new AppError(
          422,
          "RESOLUTION_REQUIRED",
          "A resolution (REFUND, REPLACEMENT, or STORE_CREDIT) is required when approving a return request."
        );
      }

      if (resolution === Resolution.REFUND) {
        const amountNum = refundAmount !== null && refundAmount !== undefined ? Number(refundAmount) : 0;
        if (isNaN(amountNum) || amountNum <= 0) {
          throw new AppError(
            422,
            "INVALID_REFUND_AMOUNT",
            "A refund amount greater than 0 is strictly required when resolution is REFUND."
          );
        }
      } else {
        if (refundAmount !== null && refundAmount !== undefined) {
          const amountNum = Number(refundAmount);
          if (!isNaN(amountNum) && amountNum > 0) {
            throw new AppError(
              422,
              "UNEXPECTED_REFUND_AMOUNT",
              `Refund amount is not allowed when resolution is '${resolution}'. It must be null.`
            );
          }
        }
      }
    }
  }

  /**
   * Rule 4: Locked once decided.
   * Once a request reaches APPROVED, REJECTED, or COMPLETED, its customer and item details can no longer be edited.
   */
  static validateCanEditDetails(currentStatus: RequestStatus): void {
    if (!EDITABLE_STATUSES.includes(currentStatus)) {
      throw new AppError(
        409,
        "REQUEST_LOCKED",
        `Request details are locked once decided (${currentStatus}) and cannot be edited. Notes may still be added.`
      );
    }
  }

  /**
   * Rule 5: Removal eligibility.
   * Only requests that are OPEN or REJECTED may be removed.
   */
  static validateCanRemove(currentStatus: RequestStatus): void {
    if (!REMOVABLE_STATUSES.includes(currentStatus)) {
      throw new AppError(
        409,
        "CANNOT_REMOVE_REQUEST",
        `Only requests in OPEN or REJECTED status may be removed from the desk. Current status is '${currentStatus}'.`
      );
    }
  }
}

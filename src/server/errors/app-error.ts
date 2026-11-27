export type ErrorCode =
  | "NOT_FOUND"
  | "VALIDATION_ERROR"
  | "INVALID_STATUS_TRANSITION"
  | "RESOLUTION_REQUIRED"
  | "INVALID_REFUND_AMOUNT"
  | "UNEXPECTED_REFUND_AMOUNT"
  | "DUPLICATE_LIVE_REQUEST"
  | "REQUEST_LOCKED"
  | "CANNOT_REMOVE_REQUEST"
  | "INTERNAL_SERVER_ERROR";

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: ErrorCode;
  public readonly details?: unknown;

  constructor(statusCode: number, code: ErrorCode, message: string, details?: unknown) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    Object.setPrototypeOf(this, AppError.prototype);
  }
}

export function isAppError(error: unknown): error is AppError {
  return error instanceof AppError;
}

export function errorResponse(error: unknown) {
  if (isAppError(error)) {
    return {
      status: error.statusCode,
      body: {
        success: false,
        error: {
          code: error.code,
          message: error.message,
          ...(error.details ? { details: error.details } : {}),
        },
      },
    };
  }

  // Handle Prisma unique constraint errors as 409
  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code: string }).code === "P2002"
  ) {
    const meta = (error as { meta?: { target?: string[] } }).meta;
    const isLiveConstraint =
      meta?.target?.includes("orderId") ||
      meta?.target?.includes("unique_live_order_item") ||
      meta?.target?.includes("reference");

    return {
      status: 409,
      body: {
        success: false,
        error: {
          code: isLiveConstraint ? "DUPLICATE_LIVE_REQUEST" : "CONFLICT",
          message: isLiveConstraint
            ? "A live return request already exists for this item on the same order."
            : "A conflict occurred with unique constraints.",
        },
      },
    };
  }

  console.error("Unhandled error:", error);
  return {
    status: 500,
    body: {
      success: false,
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: "An unexpected internal server error occurred.",
      },
    },
  };
}

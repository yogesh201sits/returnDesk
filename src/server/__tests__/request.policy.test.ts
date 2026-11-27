import { describe, it, expect } from "vitest";
import { RequestPolicy, LEGAL_STATUS_TRANSITIONS } from "../policies/request.policy";
import { RequestStatus, Resolution } from "@prisma/client";
import { AppError } from "../errors/app-error";

describe("Business Rule 1: Legal Status Transitions", () => {
  it("allows legal transition: OPEN -> IN_REVIEW", () => {
    expect(() => {
      RequestPolicy.validateStatusTransition(RequestStatus.OPEN, RequestStatus.IN_REVIEW);
    }).not.toThrow();
  });

  it("allows legal transition: IN_REVIEW -> APPROVED", () => {
    expect(() => {
      RequestPolicy.validateStatusTransition(RequestStatus.IN_REVIEW, RequestStatus.APPROVED);
    }).not.toThrow();
  });

  it("allows legal transition: IN_REVIEW -> REJECTED", () => {
    expect(() => {
      RequestPolicy.validateStatusTransition(RequestStatus.IN_REVIEW, RequestStatus.REJECTED);
    }).not.toThrow();
  });

  it("allows legal transition: APPROVED -> COMPLETED", () => {
    expect(() => {
      RequestPolicy.validateStatusTransition(RequestStatus.APPROVED, RequestStatus.COMPLETED);
    }).not.toThrow();
  });

  it("refuses illegal transition: OPEN -> COMPLETED with 409", () => {
    expect(() => {
      RequestPolicy.validateStatusTransition(RequestStatus.OPEN, RequestStatus.COMPLETED);
    }).toThrowError(AppError);

    try {
      RequestPolicy.validateStatusTransition(RequestStatus.OPEN, RequestStatus.COMPLETED);
    } catch (err) {
      const appErr = err as AppError;
      expect(appErr.statusCode).toBe(409);
      expect(appErr.code).toBe("INVALID_STATUS_TRANSITION");
    }
  });

  it("refuses transition out of final state REJECTED with 409", () => {
    expect(() => {
      RequestPolicy.validateStatusTransition(RequestStatus.REJECTED, RequestStatus.OPEN);
    }).toThrowError(AppError);

    try {
      RequestPolicy.validateStatusTransition(RequestStatus.REJECTED, RequestStatus.IN_REVIEW);
    } catch (err) {
      const appErr = err as AppError;
      expect(appErr.statusCode).toBe(409);
      expect(appErr.code).toBe("INVALID_STATUS_TRANSITION");
    }
  });

  it("refuses transition out of final state COMPLETED with 409", () => {
    try {
      RequestPolicy.validateStatusTransition(RequestStatus.COMPLETED, RequestStatus.OPEN);
    } catch (err) {
      const appErr = err as AppError;
      expect(appErr.statusCode).toBe(409);
      expect(appErr.code).toBe("INVALID_STATUS_TRANSITION");
    }
  });

  it("refuses transitioning to same status with 409", () => {
    try {
      RequestPolicy.validateStatusTransition(RequestStatus.OPEN, RequestStatus.OPEN);
    } catch (err) {
      const appErr = err as AppError;
      expect(appErr.statusCode).toBe(409);
    }
  });
});

describe("Business Rule 2: Approval Requires Resolution & Refund Rules", () => {
  it("refuses approving without a resolution with 422", () => {
    try {
      RequestPolicy.validateApprovalResolution(RequestStatus.APPROVED, null, null);
      expect.fail("Should have thrown AppError");
    } catch (err) {
      const appErr = err as AppError;
      expect(appErr.statusCode).toBe(422);
      expect(appErr.code).toBe("RESOLUTION_REQUIRED");
    }
  });

  it("refuses REFUND resolution without a positive refund amount with 422", () => {
    try {
      RequestPolicy.validateApprovalResolution(RequestStatus.APPROVED, Resolution.REFUND, 0);
      expect.fail("Should have thrown AppError");
    } catch (err) {
      const appErr = err as AppError;
      expect(appErr.statusCode).toBe(422);
      expect(appErr.code).toBe("INVALID_REFUND_AMOUNT");
    }
  });

  it("refuses REFUND resolution with negative refund amount with 422", () => {
    try {
      RequestPolicy.validateApprovalResolution(RequestStatus.APPROVED, Resolution.REFUND, -50);
      expect.fail("Should have thrown AppError");
    } catch (err) {
      const appErr = err as AppError;
      expect(appErr.statusCode).toBe(422);
      expect(appErr.code).toBe("INVALID_REFUND_AMOUNT");
    }
  });

  it("allows REFUND resolution with positive refund amount", () => {
    expect(() => {
      RequestPolicy.validateApprovalResolution(RequestStatus.APPROVED, Resolution.REFUND, 99.99);
    }).not.toThrow();
  });

  it("refuses non-refund resolution (REPLACEMENT) with a refund amount with 422", () => {
    try {
      RequestPolicy.validateApprovalResolution(RequestStatus.APPROVED, Resolution.REPLACEMENT, 50);
      expect.fail("Should have thrown AppError");
    } catch (err) {
      const appErr = err as AppError;
      expect(appErr.statusCode).toBe(422);
      expect(appErr.code).toBe("UNEXPECTED_REFUND_AMOUNT");
    }
  });

  it("allows REPLACEMENT resolution with null refund amount", () => {
    expect(() => {
      RequestPolicy.validateApprovalResolution(RequestStatus.APPROVED, Resolution.REPLACEMENT, null);
    }).not.toThrow();
  });

  it("allows STORE_CREDIT resolution with null refund amount", () => {
    expect(() => {
      RequestPolicy.validateApprovalResolution(RequestStatus.APPROVED, Resolution.STORE_CREDIT, null);
    }).not.toThrow();
  });
});

describe("Business Rule 4: Locked Once Decided", () => {
  it("allows editing details when status is OPEN", () => {
    expect(() => {
      RequestPolicy.validateCanEditDetails(RequestStatus.OPEN);
    }).not.toThrow();
  });

  it("allows editing details when status is IN_REVIEW", () => {
    expect(() => {
      RequestPolicy.validateCanEditDetails(RequestStatus.IN_REVIEW);
    }).not.toThrow();
  });

  it("refuses editing details when status is APPROVED with 409", () => {
    try {
      RequestPolicy.validateCanEditDetails(RequestStatus.APPROVED);
      expect.fail("Should have thrown");
    } catch (err) {
      const appErr = err as AppError;
      expect(appErr.statusCode).toBe(409);
      expect(appErr.code).toBe("REQUEST_LOCKED");
    }
  });

  it("refuses editing details when status is REJECTED with 409", () => {
    try {
      RequestPolicy.validateCanEditDetails(RequestStatus.REJECTED);
      expect.fail("Should have thrown");
    } catch (err) {
      const appErr = err as AppError;
      expect(appErr.statusCode).toBe(409);
      expect(appErr.code).toBe("REQUEST_LOCKED");
    }
  });

  it("refuses editing details when status is COMPLETED with 409", () => {
    try {
      RequestPolicy.validateCanEditDetails(RequestStatus.COMPLETED);
      expect.fail("Should have thrown");
    } catch (err) {
      const appErr = err as AppError;
      expect(appErr.statusCode).toBe(409);
      expect(appErr.code).toBe("REQUEST_LOCKED");
    }
  });
});

describe("Business Rule 5: Removal Eligibility", () => {
  it("allows removing OPEN request", () => {
    expect(() => {
      RequestPolicy.validateCanRemove(RequestStatus.OPEN);
    }).not.toThrow();
  });

  it("allows removing REJECTED request", () => {
    expect(() => {
      RequestPolicy.validateCanRemove(RequestStatus.REJECTED);
    }).not.toThrow();
  });

  it("refuses removing IN_REVIEW request with 409", () => {
    try {
      RequestPolicy.validateCanRemove(RequestStatus.IN_REVIEW);
      expect.fail("Should have thrown");
    } catch (err) {
      const appErr = err as AppError;
      expect(appErr.statusCode).toBe(409);
      expect(appErr.code).toBe("CANNOT_REMOVE_REQUEST");
    }
  });

  it("refuses removing APPROVED request with 409", () => {
    try {
      RequestPolicy.validateCanRemove(RequestStatus.APPROVED);
      expect.fail("Should have thrown");
    } catch (err) {
      const appErr = err as AppError;
      expect(appErr.statusCode).toBe(409);
      expect(appErr.code).toBe("CANNOT_REMOVE_REQUEST");
    }
  });

  it("refuses removing COMPLETED request with 409", () => {
    try {
      RequestPolicy.validateCanRemove(RequestStatus.COMPLETED);
      expect.fail("Should have thrown");
    } catch (err) {
      const appErr = err as AppError;
      expect(appErr.statusCode).toBe(409);
      expect(appErr.code).toBe("CANNOT_REMOVE_REQUEST");
    }
  });
});

import { describe, it, expect } from "vitest";
import {
  CreateRequestSchema,
  TransitionStatusSchema,
  CreateNoteSchema,
  RequestQuerySchema,
} from "../../lib/validations/request.schema";
import { ReturnReason, RequestStatus, Resolution } from "@prisma/client";

describe("Input Validation Schemas", () => {
  describe("CreateRequestSchema", () => {
    it("validates valid create request input", () => {
      const valid = {
        customerName: "Rahul Sharma",
        email: "rahul@example.com",
        phone: "+91 9876543210",
        orderId: "ORD-1001",
        itemName: "Nike Shoes",
        quantity: 2,
        reason: ReturnReason.DAMAGED,
        description: "Sole cracked",
      };

      const result = CreateRequestSchema.safeParse(valid);
      expect(result.success).toBe(true);
    });

    it("rejects invalid email", () => {
      const invalid = {
        customerName: "Rahul",
        email: "not-an-email",
        orderId: "ORD-1001",
        itemName: "Nike Shoes",
        quantity: 1,
        reason: ReturnReason.DAMAGED,
      };

      const result = CreateRequestSchema.safeParse(invalid);
      expect(result.success).toBe(false);
    });

    it("rejects zero or negative quantity", () => {
      const invalid = {
        customerName: "Rahul",
        email: "rahul@example.com",
        orderId: "ORD-1001",
        itemName: "Nike Shoes",
        quantity: 0,
        reason: ReturnReason.DAMAGED,
      };

      const result = CreateRequestSchema.safeParse(invalid);
      expect(result.success).toBe(false);
    });
  });

  describe("TransitionStatusSchema", () => {
    it("validates valid approval input with refund", () => {
      const valid = {
        targetStatus: RequestStatus.APPROVED,
        resolution: Resolution.REFUND,
        refundAmount: 149.99,
        decisionNote: "Approved after inspection",
      };

      const result = TransitionStatusSchema.safeParse(valid);
      expect(result.success).toBe(true);
    });

    it("rejects non-positive refund amount", () => {
      const invalid = {
        targetStatus: RequestStatus.APPROVED,
        resolution: Resolution.REFUND,
        refundAmount: -10,
      };

      const result = TransitionStatusSchema.safeParse(invalid);
      expect(result.success).toBe(false);
    });
  });

  describe("CreateNoteSchema", () => {
    it("validates non-empty note content", () => {
      const result = CreateNoteSchema.safeParse({ content: "Inspected product photos." });
      expect(result.success).toBe(true);
    });

    it("rejects blank or empty note content", () => {
      const result = CreateNoteSchema.safeParse({ content: "   " });
      expect(result.success).toBe(false);
    });
  });

  describe("RequestQuerySchema", () => {
    it("defaults pagination and sorting safely", () => {
      const parsed = RequestQuerySchema.parse({});
      expect(parsed.page).toBe(1);
      expect(parsed.limit).toBe(10);
      expect(parsed.sort).toBe("createdAt");
      expect(parsed.order).toBe("desc");
    });
  });
});

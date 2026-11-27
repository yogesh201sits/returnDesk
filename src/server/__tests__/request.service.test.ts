import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { RequestService } from "../services/request.service";
import { RequestStatus, ReturnReason, Resolution } from "@prisma/client";
import { AppError } from "../errors/app-error";
import { prisma } from "../../lib/prisma";

describe("RequestService Live Integration Tests", () => {
  let testOrderId: string;
  let testItemName: string;

  beforeAll(() => {
    testOrderId = `TEST-ORD-${Date.now()}`;
    testItemName = "Test Integration Wireless Headphones";
  });

  afterAll(async () => {
    // Cleanup test records
    await prisma.requestEvent.deleteMany({
      where: { request: { orderId: testOrderId } },
    });
    await prisma.requestNote.deleteMany({
      where: { request: { orderId: testOrderId } },
    });
    await prisma.returnRequest.deleteMany({
      where: { orderId: testOrderId },
    });
  });

  it("Rule 3 & Creation: creates a return request with generated reference", async () => {
    const created = await RequestService.createRequest({
      customerName: "Integration Test User",
      email: "test.integration@example.com",
      phone: "+91 99999 88888",
      orderId: testOrderId,
      itemName: testItemName,
      quantity: 1,
      reason: ReturnReason.DAMAGED,
      description: "Integration test description",
    });

    expect(created).toBeDefined();
    expect(created.reference).toMatch(/^RET-\d{4}-\d{4}$/);
    expect(created.status).toBe(RequestStatus.OPEN);
    expect(created.orderId).toBe(testOrderId);
    expect(created.itemName).toBe(testItemName);
  });

  it("Rule 3: refuses creating duplicate live request for same order and item with 409", async () => {
    try {
      await RequestService.createRequest({
        customerName: "Integration Test User",
        email: "test.integration@example.com",
        orderId: testOrderId,
        itemName: testItemName,
        quantity: 1,
        reason: ReturnReason.WRONG_ITEM,
      });
      expect.fail("Should have thrown DUPLICATE_LIVE_REQUEST");
    } catch (err) {
      const appErr = err as AppError;
      expect(appErr.statusCode).toBe(409);
      expect(appErr.code).toBe("DUPLICATE_LIVE_REQUEST");
    }
  });

  it("Rule 1: transitions OPEN -> IN_REVIEW", async () => {
    const existing = await RequestService.listRequests({
      q: testOrderId,
      page: 1,
      limit: 1,
      sort: "createdAt",
      order: "desc",
    });

    const target = existing.items[0];
    const transitioned = await RequestService.transitionStatus(target.id, {
      targetStatus: RequestStatus.IN_REVIEW,
    });

    expect(transitioned.status).toBe(RequestStatus.IN_REVIEW);
  });

  it("Rule 1: refuses illegal transition IN_REVIEW -> COMPLETED with 409", async () => {
    const existing = await RequestService.listRequests({
      q: testOrderId,
      page: 1,
      limit: 1,
      sort: "createdAt",
      order: "desc",
    });

    const target = existing.items[0];
    try {
      await RequestService.transitionStatus(target.id, {
        targetStatus: RequestStatus.COMPLETED,
      });
      expect.fail("Should have thrown INVALID_STATUS_TRANSITION");
    } catch (err) {
      const appErr = err as AppError;
      expect(appErr.statusCode).toBe(409);
      expect(appErr.code).toBe("INVALID_STATUS_TRANSITION");
    }
  });

  it("Rule 2: refuses approving without resolution with 422", async () => {
    const existing = await RequestService.listRequests({
      q: testOrderId,
      page: 1,
      limit: 1,
      sort: "createdAt",
      order: "desc",
    });

    const target = existing.items[0];
    try {
      await RequestService.transitionStatus(target.id, {
        targetStatus: RequestStatus.APPROVED,
      });
      expect.fail("Should have thrown RESOLUTION_REQUIRED");
    } catch (err) {
      const appErr = err as AppError;
      expect(appErr.statusCode).toBe(422);
      expect(appErr.code).toBe("RESOLUTION_REQUIRED");
    }
  });

  it("Rule 2: allows approval with REFUND and valid refund amount", async () => {
    const existing = await RequestService.listRequests({
      q: testOrderId,
      page: 1,
      limit: 1,
      sort: "createdAt",
      order: "desc",
    });

    const target = existing.items[0];
    const approved = await RequestService.transitionStatus(target.id, {
      targetStatus: RequestStatus.APPROVED,
      resolution: Resolution.REFUND,
      refundAmount: 79.99,
      decisionNote: "Approved for full refund",
    });

    expect(approved.status).toBe(RequestStatus.APPROVED);
    expect(approved.resolution).toBe(Resolution.REFUND);
    expect(Number(approved.refundAmount)).toBe(79.99);
  });

  it("Rule 4: refuses editing details once approved with 409", async () => {
    const existing = await RequestService.listRequests({
      q: testOrderId,
      page: 1,
      limit: 1,
      sort: "createdAt",
      order: "desc",
    });

    const target = existing.items[0];
    try {
      await RequestService.updateRequest(target.id, {
        itemName: "Attempted Name Change",
      });
      expect.fail("Should have thrown REQUEST_LOCKED");
    } catch (err) {
      const appErr = err as AppError;
      expect(appErr.statusCode).toBe(409);
      expect(appErr.code).toBe("REQUEST_LOCKED");
    }
  });

  it("Append-only notes: can append notes to approved request", async () => {
    const existing = await RequestService.listRequests({
      q: testOrderId,
      page: 1,
      limit: 1,
      sort: "createdAt",
      order: "desc",
    });

    const target = existing.items[0];
    const note = await RequestService.addNote(target.id, {
      authorName: "Audit Inspector",
      content: "Inspected approved request.",
    });

    expect(note).toBeDefined();
    expect(note.content).toBe("Inspected approved request.");

    const notes = await RequestService.getNotes(target.id);
    expect(notes.some((n) => n.content === "Inspected approved request.")).toBe(true);
  });

  it("Rule 5: refuses removing APPROVED request with 409", async () => {
    const existing = await RequestService.listRequests({
      q: testOrderId,
      page: 1,
      limit: 1,
      sort: "createdAt",
      order: "desc",
    });

    const target = existing.items[0];
    try {
      await RequestService.removeRequest(target.id);
      expect.fail("Should have thrown CANNOT_REMOVE_REQUEST");
    } catch (err) {
      const appErr = err as AppError;
      expect(appErr.statusCode).toBe(409);
      expect(appErr.code).toBe("CANNOT_REMOVE_REQUEST");
    }
  });

  it("Transitions APPROVED -> COMPLETED, and allows new request for same order/item once completed", async () => {
    const existing = await RequestService.listRequests({
      q: testOrderId,
      page: 1,
      limit: 1,
      sort: "createdAt",
      order: "desc",
    });

    const target = existing.items[0];
    const completed = await RequestService.transitionStatus(target.id, {
      targetStatus: RequestStatus.COMPLETED,
    });

    expect(completed.status).toBe(RequestStatus.COMPLETED);

    // Now earlier request is COMPLETED (no longer live), so raising a new request for same order/item MUST SUCCEED
    const newReq = await RequestService.createRequest({
      customerName: "Integration Test User",
      email: "test.integration@example.com",
      orderId: testOrderId,
      itemName: testItemName,
      quantity: 1,
      reason: ReturnReason.CHANGED_MIND,
    });

    expect(newReq).toBeDefined();
    expect(newReq.status).toBe(RequestStatus.OPEN);

    // Rule 5: now can remove the new OPEN request
    const removalResult = await RequestService.removeRequest(newReq.id);
    expect(removalResult.success).toBe(true);

    // Fetching the removed request now throws 404
    try {
      await RequestService.getRequestById(newReq.id);
      expect.fail("Should have thrown NOT_FOUND");
    } catch (err) {
      const appErr = err as AppError;
      expect(appErr.statusCode).toBe(404);
      expect(appErr.code).toBe("NOT_FOUND");
    }
  });
});

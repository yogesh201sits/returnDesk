import { RequestPolicy } from "../policies/request.policy";
import { RequestRepository } from "../repositories/request.repository";
import { AppError } from "../errors/app-error";
import {
  CreateRequestInput,
  UpdateRequestInput,
  TransitionStatusInput,
  CreateNoteInput,
  RequestQueryInput,
} from "@/lib/validations/request.schema";
import { RequestStatus } from "@prisma/client";

export class RequestService {
  /**
   * Create a new return request with full business rule enforcement
   */
  static async createRequest(input: CreateRequestInput) {
    // Rule 3: Check for active/live request for same order and item
    const existingActive = await RequestRepository.findActiveByOrderAndItem(
      input.orderId,
      input.itemName
    );

    if (existingActive) {
      throw new AppError(
        409,
        "DUPLICATE_LIVE_REQUEST",
        `A live return request (${existingActive.reference}) already exists for item '${input.itemName}' on order '${input.orderId}'. New requests can only be raised once earlier requests reach Rejected or Completed.`
      );
    }

    // Upsert customer
    const customer = await RequestRepository.upsertCustomer(
      input.customerName,
      input.email,
      input.phone
    );

    // Generate unique reference
    const reference = await RequestRepository.generateNextReference();

    // Create request with audit trail
    return RequestRepository.createRequest({
      reference,
      customerId: customer.id,
      orderId: input.orderId,
      itemName: input.itemName,
      quantity: input.quantity,
      reason: input.reason,
      description: input.description,
    });
  }

  /**
   * List requests with server-side filters, search, sorting, and pagination
   */
  static async listRequests(query: RequestQueryInput) {
    return RequestRepository.listRequests(query);
  }

  /**
   * Get single request details by ID
   */
  static async getRequestById(id: string) {
    const request = await RequestRepository.findById(id);
    if (!request) {
      throw new AppError(
        404,
        "NOT_FOUND",
        `Return request with ID '${id}' was not found or has been removed from the desk.`
      );
    }
    return request;
  }

  /**
   * Update request details (Rule 4: locked once decided)
   */
  static async updateRequest(id: string, input: UpdateRequestInput) {
    const existing = await RequestRepository.findById(id);
    if (!existing) {
      throw new AppError(
        404,
        "NOT_FOUND",
        `Return request with ID '${id}' was not found or has been removed from the desk.`
      );
    }

    // Rule 4: Locked once decided
    RequestPolicy.validateCanEditDetails(existing.status);

    // If changing orderId or itemName, check Rule 3 (no duplicate live requests)
    const targetOrderId = input.orderId ?? existing.orderId;
    const targetItemName = input.itemName ?? existing.itemName;

    if (
      (input.orderId && input.orderId !== existing.orderId) ||
      (input.itemName && input.itemName !== existing.itemName)
    ) {
      const duplicate = await RequestRepository.findActiveByOrderAndItem(
        targetOrderId,
        targetItemName,
        existing.id
      );

      if (duplicate) {
        throw new AppError(
          409,
          "DUPLICATE_LIVE_REQUEST",
          `Cannot update request: another live request (${duplicate.reference}) already exists for item '${targetItemName}' on order '${targetOrderId}'.`
        );
      }
    }

    let customerId = existing.customerId;
    if (input.customerName || input.email || input.phone !== undefined) {
      const customer = await RequestRepository.upsertCustomer(
        input.customerName ?? existing.customer.name,
        input.email ?? existing.customer.email,
        input.phone !== undefined ? input.phone : existing.customer.phone
      );
      customerId = customer.id;
    }

    return RequestRepository.updateDetails(id, {
      customerId,
      orderId: input.orderId,
      itemName: input.itemName,
      quantity: input.quantity,
      reason: input.reason,
      description: input.description,
    });
  }

  /**
   * Transition request status (Rule 1 & Rule 2)
   */
  static async transitionStatus(id: string, input: TransitionStatusInput) {
    const existing = await RequestRepository.findById(id);
    if (!existing) {
      throw new AppError(
        404,
        "NOT_FOUND",
        `Return request with ID '${id}' was not found or has been removed from the desk.`
      );
    }

    // Rule 1: Validate legal state transition
    RequestPolicy.validateStatusTransition(existing.status, input.targetStatus);

    // Rule 2: Validate approval resolution and refund amount
    RequestPolicy.validateApprovalResolution(
      input.targetStatus,
      input.resolution,
      input.refundAmount
    );

    return RequestRepository.transitionStatus(
      id,
      existing.status,
      input.targetStatus,
      input.resolution,
      input.refundAmount,
      input.decisionNote
    );
  }

  /**
   * Soft-delete / remove request (Rule 5)
   */
  static async removeRequest(id: string) {
    const existing = await RequestRepository.findById(id);
    if (!existing) {
      throw new AppError(
        404,
        "NOT_FOUND",
        `Return request with ID '${id}' was not found or has already been removed.`
      );
    }

    // Rule 5: Only OPEN or REJECTED may be removed
    RequestPolicy.validateCanRemove(existing.status);

    await RequestRepository.softDelete(id, existing.status);
    return {
      success: true,
      message: `Return request ${existing.reference} has been removed from the desk.`,
    };
  }

  /**
   * Add note (append-only, permitted in any status)
   */
  static async addNote(id: string, input: CreateNoteInput) {
    const existing = await RequestRepository.findById(id);
    if (!existing) {
      throw new AppError(
        404,
        "NOT_FOUND",
        `Return request with ID '${id}' was not found or has been removed from the desk.`
      );
    }

    return RequestRepository.addNote(id, input.authorName, input.content);
  }

  /**
   * Get notes for a request
   */
  static async getNotes(id: string) {
    const existing = await RequestRepository.findById(id);
    if (!existing) {
      throw new AppError(
        404,
        "NOT_FOUND",
        `Return request with ID '${id}' was not found or has been removed from the desk.`
      );
    }

    return RequestRepository.getNotes(id);
  }

  /**
   * Dashboard statistics
   */
  static async getDashboardStats() {
    return RequestRepository.getDashboardStats();
  }
}

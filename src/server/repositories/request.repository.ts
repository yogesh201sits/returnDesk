import { prisma } from "@/lib/prisma";
import { Prisma, RequestStatus, ReturnReason, Resolution } from "@prisma/client";
import { RequestQueryInput } from "@/lib/validations/request.schema";

export class RequestRepository {
  /**
   * Generates a unique, monotonic, human-readable reference: RET-YYYY-XXXX (e.g. RET-2026-0001)
   */
  static async generateNextReference(): Promise<string> {
    const year = new Date().getFullYear();
    const prefix = `RET-${year}-`;

    const latest = await prisma.returnRequest.findFirst({
      where: {
        reference: {
          startsWith: prefix,
        },
      },
      orderBy: {
        reference: "desc",
      },
      select: {
        reference: true,
      },
    });

    let nextNumber = 1;
    if (latest && latest.reference) {
      const parts = latest.reference.split("-");
      const numPart = parseInt(parts[2], 10);
      if (!isNaN(numPart)) {
        nextNumber = numPart + 1;
      }
    }

    return `${prefix}${String(nextNumber).padStart(4, "0")}`;
  }

  /**
   * Finds an active/live return request for the same order and item
   */
  static async findActiveByOrderAndItem(
    orderId: string,
    itemName: string,
    excludeId?: string
  ) {
    return prisma.returnRequest.findFirst({
      where: {
        orderId: { equals: orderId.trim(), mode: "insensitive" },
        itemName: { equals: itemName.trim(), mode: "insensitive" },
        deletedAt: null,
        status: {
          notIn: [RequestStatus.REJECTED, RequestStatus.COMPLETED],
        },
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
    });
  }

  /**
   * Find or create a Customer by email
   */
  static async upsertCustomer(name: string, email: string, phone?: string | null) {
    const normalizedEmail = email.trim().toLowerCase();
    const existing = await prisma.customer.findFirst({
      where: { email: { equals: normalizedEmail, mode: "insensitive" } },
    });

    if (existing) {
      return prisma.customer.update({
        where: { id: existing.id },
        data: {
          name: name.trim(),
          phone: phone !== undefined ? (phone?.trim() || null) : existing.phone,
        },
      });
    }

    return prisma.customer.create({
      data: {
        name: name.trim(),
        email: normalizedEmail,
        phone: phone?.trim() || null,
      },
    });
  }

  /**
   * Create a new return request with audit event
   */
  static async createRequest(data: {
    reference: string;
    customerId: string;
    orderId: string;
    itemName: string;
    quantity: number;
    reason: ReturnReason;
    description?: string | null;
  }) {
    return prisma.$transaction(async (tx) => {
      const request = await tx.returnRequest.create({
        data: {
          reference: data.reference,
          customerId: data.customerId,
          orderId: data.orderId.trim(),
          itemName: data.itemName.trim(),
          quantity: data.quantity,
          reason: data.reason,
          status: RequestStatus.OPEN,
          description: data.description?.trim() || null,
        },
        include: {
          customer: true,
        },
      });

      await tx.requestEvent.create({
        data: {
          requestId: request.id,
          eventType: "REQUEST_CREATED",
          metadata: {
            reference: request.reference,
            orderId: request.orderId,
            itemName: request.itemName,
            quantity: request.quantity,
            reason: request.reason,
          },
        },
      });

      return request;
    });
  }

  /**
   * List return requests with server-side search, filtering, sorting, and pagination
   */
  static async listRequests(query: RequestQueryInput) {
    const { q, status, reason, page, limit, sort, order } = query;
    const skip = (page - 1) * limit;

    const where: Prisma.ReturnRequestWhereInput = {
      deletedAt: null, // rule 5: deleted requests never appear in standard listing
    };

    if (status) {
      where.status = status;
    }

    if (reason) {
      where.reason = reason;
    }

    if (q && q.trim().length > 0) {
      const searchTerm = q.trim();
      where.OR = [
        { reference: { contains: searchTerm, mode: "insensitive" } },
        { orderId: { contains: searchTerm, mode: "insensitive" } },
        { itemName: { contains: searchTerm, mode: "insensitive" } },
        {
          customer: {
            OR: [
              { name: { contains: searchTerm, mode: "insensitive" } },
              { email: { contains: searchTerm, mode: "insensitive" } },
            ],
          },
        },
      ];
    }

    // Build orderBy
    let orderBy: Prisma.ReturnRequestOrderByWithRelationInput;
    if (sort === "customer") {
      orderBy = { customer: { name: order } };
    } else {
      orderBy = { [sort]: order };
    }

    const [items, total] = await Promise.all([
      prisma.returnRequest.findMany({
        where,
        include: {
          customer: true,
          _count: {
            select: { notes: true },
          },
        },
        orderBy,
        skip,
        take: limit,
      }),
      prisma.returnRequest.count({ where }),
    ]);

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    };
  }

  /**
   * Find a single request by ID (must not be soft-deleted)
   */
  static async findById(id: string) {
    return prisma.returnRequest.findFirst({
      where: {
        id,
        deletedAt: null,
      },
      include: {
        customer: true,
        notes: {
          orderBy: { createdAt: "asc" },
        },
        events: {
          orderBy: { createdAt: "asc" },
        },
      },
    });
  }

  /**
   * Update request customer and item details (only allowed if OPEN or IN_REVIEW)
   */
  static async updateDetails(
    id: string,
    data: {
      customerId?: string;
      orderId?: string;
      itemName?: string;
      quantity?: number;
      reason?: ReturnReason;
      description?: string | null;
    }
  ) {
    return prisma.$transaction(async (tx) => {
      const updated = await tx.returnRequest.update({
        where: { id },
        data: {
          ...(data.customerId ? { customerId: data.customerId } : {}),
          ...(data.orderId ? { orderId: data.orderId.trim() } : {}),
          ...(data.itemName ? { itemName: data.itemName.trim() } : {}),
          ...(data.quantity ? { quantity: data.quantity } : {}),
          ...(data.reason ? { reason: data.reason } : {}),
          ...(data.description !== undefined ? { description: data.description?.trim() || null } : {}),
        },
        include: {
          customer: true,
        },
      });

      await tx.requestEvent.create({
        data: {
          requestId: id,
          eventType: "DETAILS_UPDATED",
          metadata: data,
        },
      });

      return updated;
    });
  }

  /**
   * Execute status transition with resolution, audit event, and optional note
   */
  static async transitionStatus(
    id: string,
    previousStatus: RequestStatus,
    targetStatus: RequestStatus,
    resolution?: Resolution | null,
    refundAmount?: number | null,
    decisionNote?: string | null
  ) {
    return prisma.$transaction(async (tx) => {
      const updateData: Prisma.ReturnRequestUpdateInput = {
        status: targetStatus,
      };

      if (targetStatus === RequestStatus.APPROVED) {
        updateData.resolution = resolution;
        updateData.refundAmount =
          resolution === Resolution.REFUND && refundAmount ? new Prisma.Decimal(refundAmount) : null;
      }

      const updated = await tx.returnRequest.update({
        where: { id },
        data: updateData,
        include: {
          customer: true,
        },
      });

      await tx.requestEvent.create({
        data: {
          requestId: id,
          eventType: `STATUS_TRANSITION_${targetStatus}`,
          metadata: {
            from: previousStatus,
            to: targetStatus,
            resolution: updateData.resolution ?? null,
            refundAmount: refundAmount ?? null,
            note: decisionNote ?? null,
          },
        },
      });

      if (decisionNote && decisionNote.trim().length > 0) {
        await tx.requestNote.create({
          data: {
            requestId: id,
            authorName: "Support Agent",
            content: decisionNote.trim(),
          },
        });
      }

      return updated;
    });
  }

  /**
   * Soft-delete a request (deletedAt timestamp) and log event
   */
  static async softDelete(id: string, currentStatus: RequestStatus) {
    return prisma.$transaction(async (tx) => {
      const updated = await tx.returnRequest.update({
        where: { id },
        data: {
          deletedAt: new Date(),
        },
      });

      await tx.requestEvent.create({
        data: {
          requestId: id,
          eventType: "REQUEST_REMOVED",
          metadata: {
            statusAtRemoval: currentStatus,
            removedAt: new Date().toISOString(),
          },
        },
      });

      return updated;
    });
  }

  /**
   * Append-only note creation
   */
  static async addNote(requestId: string, authorName: string, content: string) {
    return prisma.$transaction(async (tx) => {
      const note = await tx.requestNote.create({
        data: {
          requestId,
          authorName: authorName.trim() || "Support Agent",
          content: content.trim(),
        },
      });

      await tx.requestEvent.create({
        data: {
          requestId,
          eventType: "NOTE_ADDED",
          metadata: {
            authorName: note.authorName,
            noteId: note.id,
          },
        },
      });

      return note;
    });
  }

  /**
   * Get all notes for a request
   */
  static async getNotes(requestId: string) {
    return prisma.requestNote.findMany({
      where: { requestId },
      orderBy: { createdAt: "asc" },
    });
  }

  /**
   * Dashboard statistics
   */
  static async getDashboardStats() {
    const baseWhere = { deletedAt: null };

    const [
      total,
      open,
      inReview,
      approved,
      rejected,
      completed,
      recentRequests,
    ] = await Promise.all([
      prisma.returnRequest.count({ where: baseWhere }),
      prisma.returnRequest.count({ where: { ...baseWhere, status: RequestStatus.OPEN } }),
      prisma.returnRequest.count({ where: { ...baseWhere, status: RequestStatus.IN_REVIEW } }),
      prisma.returnRequest.count({ where: { ...baseWhere, status: RequestStatus.APPROVED } }),
      prisma.returnRequest.count({ where: { ...baseWhere, status: RequestStatus.REJECTED } }),
      prisma.returnRequest.count({ where: { ...baseWhere, status: RequestStatus.COMPLETED } }),
      prisma.returnRequest.findMany({
        where: baseWhere,
        include: { customer: true },
        orderBy: { createdAt: "desc" },
        take: 5,
      }),
    ]);

    return {
      stats: {
        total,
        open,
        inReview,
        approved,
        rejected,
        completed,
      },
      recentRequests,
    };
  }
}

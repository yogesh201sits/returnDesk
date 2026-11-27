import { z } from "zod";
import { ReturnReason, RequestStatus, Resolution } from "@prisma/client";

export const CreateRequestSchema = z.object({
  customerName: z.string().trim().min(2, "Customer name must be at least 2 characters"),
  email: z.string().trim().email("Invalid email address"),
  phone: z.string().trim().optional().or(z.literal("")),
  orderId: z.string().trim().min(1, "Order ID is required"),
  itemName: z.string().trim().min(1, "Item name is required"),
  quantity: z.coerce.number().int().min(1, "Quantity must be at least 1"),
  reason: z.nativeEnum(ReturnReason, {
    errorMap: () => ({ message: "Reason must be DAMAGED, WRONG_ITEM, SIZE_ISSUE, NOT_AS_DESCRIBED, or CHANGED_MIND" }),
  }),
  description: z.string().trim().optional(),
});

export type CreateRequestInput = z.infer<typeof CreateRequestSchema>;

export const UpdateRequestSchema = z.object({
  customerName: z.string().trim().min(2, "Customer name must be at least 2 characters").optional(),
  email: z.string().trim().email("Invalid email address").optional(),
  phone: z.string().trim().optional().nullable(),
  orderId: z.string().trim().min(1, "Order ID cannot be empty").optional(),
  itemName: z.string().trim().min(1, "Item name cannot be empty").optional(),
  quantity: z.coerce.number().int().min(1, "Quantity must be at least 1").optional(),
  reason: z.nativeEnum(ReturnReason).optional(),
  description: z.string().trim().optional().nullable(),
});

export type UpdateRequestInput = z.infer<typeof UpdateRequestSchema>;

export const TransitionStatusSchema = z.object({
  targetStatus: z.nativeEnum(RequestStatus),
  resolution: z.nativeEnum(Resolution).optional().nullable(),
  refundAmount: z.coerce.number().positive("Refund amount must be positive").optional().nullable(),
  decisionNote: z.string().trim().optional(),
});

export type TransitionStatusInput = z.infer<typeof TransitionStatusSchema>;

export const CreateNoteSchema = z.object({
  content: z.string().trim().min(1, "Note content cannot be empty"),
  authorName: z.string().trim().min(1).default("Support Agent"),
});

export type CreateNoteInput = z.infer<typeof CreateNoteSchema>;

export const RequestQuerySchema = z.object({
  q: z.string().optional().default(""),
  status: z.nativeEnum(RequestStatus).optional(),
  reason: z.nativeEnum(ReturnReason).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  sort: z.enum(["createdAt", "reference", "customer", "orderId", "status", "reason"]).default("createdAt"),
  order: z.enum(["asc", "desc"]).default("desc"),
});

export type RequestQueryInput = z.infer<typeof RequestQuerySchema>;

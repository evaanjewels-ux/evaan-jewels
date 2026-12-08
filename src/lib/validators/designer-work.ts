import { z } from "zod";

const metalSchema = z.object({
  metalName: z.string().min(1),
  variantName: z.string().min(1),
  weightInGrams: z.number().min(0),
});

const gemstoneSchema = z.object({
  gemstoneName: z.string().min(1),
  variantName: z.string().optional().default(""),
  weightInCarats: z.number().min(0).default(0),
  quantity: z.number().int().min(1).default(1),
});

const workItemSchema = z.object({
  productName: z.string().min(1),
  productCode: z.string().min(1),
  thumbnailImage: z.string().optional().default(""),
  quantity: z.number().int().min(1).default(1),
  category: z.string().optional().default(""),
  selectedSize: z.string().optional().default(""),
  selectedColor: z.string().optional().default(""),
  metals: z.array(metalSchema).default([]),
  gemstones: z.array(gemstoneSchema).default([]),
  grossWeight: z.number().min(0).optional(),
  netWeight: z.number().min(0).optional(),
  itemNotes: z.string().optional().default(""),
});

export const designerWorkCreateSchema = z.object({
  orderId: z.string().min(1, "Order is required"),
  designerId: z.string().optional(),
  items: z.array(workItemSchema).min(1, "Add at least one design item"),
  designerNotes: z.string().optional().default(""),
  specialInstructions: z.string().optional().default(""),
  dueDate: z.string().optional().or(z.literal("")),
  status: z
    .enum(["draft", "assigned", "in_progress", "completed", "cancelled"])
    .optional()
    .default("draft"),
});

export const designerWorkUpdateSchema = z.object({
  designerId: z.string().optional().nullable(),
  items: z.array(workItemSchema).min(1).optional(),
  designerNotes: z.string().optional(),
  specialInstructions: z.string().optional(),
  dueDate: z.string().optional().nullable().or(z.literal("")),
  status: z
    .enum(["draft", "assigned", "in_progress", "completed", "cancelled"])
    .optional(),
});

export type DesignerWorkCreateInput = z.infer<typeof designerWorkCreateSchema>;
export type DesignerWorkUpdateInput = z.infer<typeof designerWorkUpdateSchema>;

import { z } from "zod";

export const designerCreateSchema = z.object({
  name: z.string().min(1, "Designer name is required"),
  phone: z.string().optional().default(""),
  email: z.string().email().optional().or(z.literal("")),
  specialty: z.string().optional().default(""),
  notes: z.string().optional().default(""),
  isActive: z.boolean().optional().default(true),
});

export const designerUpdateSchema = designerCreateSchema.partial();

export const designerCommissionSchema = z.object({
  amount: z.number().positive("Commission amount must be greater than 0"),
  date: z.string().optional().or(z.date().optional()),
  note: z.string().optional().default(""),
  paymentMode: z
    .enum(["cash", "upi", "bank_transfer", "other"])
    .optional()
    .default("cash"),
  workSheet: z.string().optional(),
  workNumber: z.string().optional().default(""),
});

export type DesignerCreateInput = z.infer<typeof designerCreateSchema>;
export type DesignerCommissionInput = z.infer<typeof designerCommissionSchema>;

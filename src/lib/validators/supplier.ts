import { z } from "zod";

export const supplierCreateSchema = z.object({
  name: z.string().min(1, "Supplier name is required"),
  phone: z.string().optional().default(""),
  email: z.string().email().optional().or(z.literal("")),
  address: z.string().optional().default(""),
  gstin: z.string().optional().default(""),
  contactPerson: z.string().optional().default(""),
  notes: z.string().optional().default(""),
  isActive: z.boolean().optional().default(true),
});

export const supplierUpdateSchema = supplierCreateSchema.partial();

export type SupplierCreateInput = z.infer<typeof supplierCreateSchema>;

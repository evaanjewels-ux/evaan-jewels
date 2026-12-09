import { z } from "zod";

export const erpSettingsUpdateSchema = z.object({
  companyName: z.string().optional(),
  tagline: z.string().optional(),
  address: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().optional(),
  gstin: z.string().optional(),
  logoUrl: z.string().optional(),
  signatureUrl: z.string().optional(),
  qrCodeUrl: z.string().optional(),
  invoiceTemplate: z.enum(["classic", "modern", "compact"]).optional(),
  paperSize: z.enum(["A4", "A5", "Letter", "Thermal-80"]).optional(),
  defaultGstEnabled: z.boolean().optional(),
  defaultGstPercentage: z.number().min(0).max(40).optional(),
  smsOnSale: z.boolean().optional(),
  smsProvider: z.enum(["none", "msg91", "twilio", "custom"]).optional(),
  smsApiKey: z.string().optional(),
  smsSenderId: z.string().optional(),
  smsTemplate: z.string().optional(),
  googleDriveBackupEnabled: z.boolean().optional(),
  googleDriveFolderId: z.string().optional(),
});

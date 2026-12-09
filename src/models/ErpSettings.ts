import mongoose, { Schema, Model } from "mongoose";

export interface IErpSettings {
  _id: mongoose.Types.ObjectId;
  key: string;
  companyName: string;
  tagline: string;
  address: string;
  phone: string;
  email: string;
  gstin: string;
  logoUrl: string;
  signatureUrl: string;
  qrCodeUrl: string;
  invoiceTemplate: "classic" | "modern" | "compact";
  paperSize: "A4" | "A5" | "Letter" | "Thermal-80";
  defaultGstEnabled: boolean;
  defaultGstPercentage: number;
  smsOnSale: boolean;
  smsProvider: "none" | "msg91" | "twilio" | "custom";
  smsApiKey: string;
  smsSenderId: string;
  smsTemplate: string;
  googleDriveBackupEnabled: boolean;
  googleDriveFolderId: string;
  lastBackupAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const ErpSettingsSchema = new Schema<IErpSettings>(
  {
    key: { type: String, required: true, unique: true, default: "erp" },
    companyName: { type: String, default: "Evaan Jewels" },
    tagline: { type: String, default: "Premium Gold & Diamond Jewelry" },
    address: {
      type: String,
      default:
        "2nd Floor, B-169, Mohan Garden, Uttam Nagar, Rama Park Road, Delhi - 110059",
    },
    phone: { type: String, default: "+91 96541 48574" },
    email: { type: String, default: "" },
    gstin: { type: String, default: "07BEFPG0156P2ZC" },
    logoUrl: { type: String, default: "" },
    signatureUrl: { type: String, default: "" },
    qrCodeUrl: { type: String, default: "" },
    invoiceTemplate: {
      type: String,
      enum: ["classic", "modern", "compact"],
      default: "classic",
    },
    paperSize: {
      type: String,
      enum: ["A4", "A5", "Letter", "Thermal-80"],
      default: "A4",
    },
    defaultGstEnabled: { type: Boolean, default: true },
    defaultGstPercentage: { type: Number, default: 3 },
    smsOnSale: { type: Boolean, default: false },
    smsProvider: {
      type: String,
      enum: ["none", "msg91", "twilio", "custom"],
      default: "none",
    },
    smsApiKey: { type: String, default: "" },
    smsSenderId: { type: String, default: "" },
    smsTemplate: {
      type: String,
      default:
        "Thank you for shopping at Evaan Jewels. Bill {{billNumber}} for Rs {{amount}} is confirmed.",
    },
    googleDriveBackupEnabled: { type: Boolean, default: false },
    googleDriveFolderId: { type: String, default: "" },
    lastBackupAt: { type: Date },
  },
  { timestamps: true }
);

const ErpSettings: Model<IErpSettings> =
  mongoose.models.ErpSettings ||
  mongoose.model<IErpSettings>("ErpSettings", ErpSettingsSchema);

export default ErpSettings;

export async function getErpSettings(): Promise<IErpSettings> {
  let doc = await ErpSettings.findOne({ key: "erp" });
  if (!doc) {
    doc = await ErpSettings.create({ key: "erp" });
  }
  return doc;
}

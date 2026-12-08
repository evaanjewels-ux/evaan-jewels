import mongoose, { Schema, Model } from "mongoose";

export interface IDesignerWorkMetal {
  metalName: string;
  variantName: string;
  weightInGrams: number;
}

export interface IDesignerWorkGemstone {
  gemstoneName: string;
  variantName: string;
  weightInCarats: number;
  quantity: number;
}

export interface IDesignerWorkItem {
  productName: string;
  productCode: string;
  thumbnailImage?: string;
  quantity: number;
  category?: string;
  selectedSize?: string;
  selectedColor?: string;
  metals: IDesignerWorkMetal[];
  gemstones: IDesignerWorkGemstone[];
  grossWeight?: number;
  netWeight?: number;
  itemNotes?: string;
}

export type DesignerWorkStatus =
  | "draft"
  | "assigned"
  | "in_progress"
  | "completed"
  | "cancelled";

export interface IDesignerWork {
  _id: mongoose.Types.ObjectId;
  workNumber: string;
  order: mongoose.Types.ObjectId;
  orderNumber: string;
  orderSource?: "online" | "offline";
  designer?: mongoose.Types.ObjectId;
  designerName?: string;
  status: DesignerWorkStatus;
  items: IDesignerWorkItem[];
  /** Internal notes for the designer — no customer/price info */
  designerNotes: string;
  specialInstructions: string;
  dueDate?: Date;
  completedAt?: Date;
  createdBy: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const MetalSchema = new Schema(
  {
    metalName: { type: String, required: true },
    variantName: { type: String, required: true },
    weightInGrams: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const GemstoneSchema = new Schema(
  {
    gemstoneName: { type: String, required: true },
    variantName: { type: String, default: "" },
    weightInCarats: { type: Number, default: 0, min: 0 },
    quantity: { type: Number, default: 1, min: 1 },
  },
  { _id: false }
);

const WorkItemSchema = new Schema(
  {
    productName: { type: String, required: true },
    productCode: { type: String, required: true },
    thumbnailImage: { type: String, default: "" },
    quantity: { type: Number, default: 1, min: 1 },
    category: { type: String, default: "" },
    selectedSize: { type: String, default: "" },
    selectedColor: { type: String, default: "" },
    metals: { type: [MetalSchema], default: [] },
    gemstones: { type: [GemstoneSchema], default: [] },
    grossWeight: { type: Number, min: 0 },
    netWeight: { type: Number, min: 0 },
    itemNotes: { type: String, default: "" },
  },
  { _id: false }
);

const DesignerWorkSchema = new Schema<IDesignerWork>(
  {
    workNumber: {
      type: String,
      required: true,
      unique: true,
    },
    order: {
      type: Schema.Types.ObjectId,
      ref: "Order",
      required: true,
      index: true,
    },
    orderNumber: { type: String, required: true, index: true },
    orderSource: {
      type: String,
      enum: ["online", "offline"],
      default: "online",
    },
    designer: {
      type: Schema.Types.ObjectId,
      ref: "Designer",
      index: true,
    },
    designerName: { type: String, default: "" },
    status: {
      type: String,
      enum: ["draft", "assigned", "in_progress", "completed", "cancelled"],
      default: "draft",
      index: true,
    },
    items: {
      type: [WorkItemSchema],
      required: true,
      validate: {
        validator: (v: IDesignerWorkItem[]) => v.length > 0,
        message: "At least one design item is required",
      },
    },
    designerNotes: { type: String, default: "" },
    specialInstructions: { type: String, default: "" },
    dueDate: { type: Date },
    completedAt: { type: Date },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "Admin",
      required: true,
    },
  },
  { timestamps: true }
);

DesignerWorkSchema.index({ createdAt: -1 });
DesignerWorkSchema.index({ designer: 1, status: 1 });

const DesignerWork: Model<IDesignerWork> =
  mongoose.models.DesignerWork ||
  mongoose.model<IDesignerWork>("DesignerWork", DesignerWorkSchema);

export default DesignerWork;

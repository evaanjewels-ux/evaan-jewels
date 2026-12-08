import mongoose, { Schema, Model } from "mongoose";

export interface IDesignerCommission {
  _id?: mongoose.Types.ObjectId;
  amount: number;
  date: Date;
  note?: string;
  paymentMode?: "cash" | "upi" | "bank_transfer" | "other";
  workSheet?: mongoose.Types.ObjectId;
  workNumber?: string;
  recordedBy?: mongoose.Types.ObjectId;
}

export interface IDesigner {
  _id: mongoose.Types.ObjectId;
  name: string;
  phone?: string;
  email?: string;
  specialty?: string;
  notes?: string;
  isActive: boolean;
  totalCommissionPaid: number;
  workCount: number;
  activeWorkCount: number;
  commissions: IDesignerCommission[];
  createdAt: Date;
  updatedAt: Date;
}

const CommissionSchema = new Schema(
  {
    amount: { type: Number, required: true, min: 0 },
    date: { type: Date, default: Date.now },
    note: { type: String, default: "" },
    paymentMode: {
      type: String,
      enum: ["cash", "upi", "bank_transfer", "other"],
      default: "cash",
    },
    workSheet: { type: Schema.Types.ObjectId, ref: "DesignerWork" },
    workNumber: { type: String, default: "" },
    recordedBy: { type: Schema.Types.ObjectId, ref: "Admin" },
  },
  { _id: true }
);

const DesignerSchema = new Schema<IDesigner>(
  {
    name: {
      type: String,
      required: [true, "Designer name is required"],
      trim: true,
    },
    phone: { type: String, trim: true, default: "" },
    email: { type: String, trim: true, default: "" },
    specialty: { type: String, trim: true, default: "" },
    notes: { type: String, default: "" },
    isActive: { type: Boolean, default: true },
    totalCommissionPaid: { type: Number, default: 0, min: 0 },
    workCount: { type: Number, default: 0, min: 0 },
    activeWorkCount: { type: Number, default: 0, min: 0 },
    commissions: { type: [CommissionSchema], default: [] },
  },
  { timestamps: true }
);

DesignerSchema.index({ name: 1 });
DesignerSchema.index({ isActive: 1 });
DesignerSchema.index({ createdAt: -1 });

const Designer: Model<IDesigner> =
  mongoose.models.Designer ||
  mongoose.model<IDesigner>("Designer", DesignerSchema);

export default Designer;

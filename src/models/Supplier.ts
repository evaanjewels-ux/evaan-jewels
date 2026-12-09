import mongoose, { Schema, Model } from "mongoose";

export interface ISupplier {
  _id: mongoose.Types.ObjectId;
  name: string;
  phone?: string;
  email?: string;
  address?: string;
  gstin?: string;
  gstinVerified: boolean;
  contactPerson?: string;
  notes?: string;
  isActive: boolean;
  totalPurchases: number;
  createdAt: Date;
  updatedAt: Date;
}

const SupplierSchema = new Schema<ISupplier>(
  {
    name: { type: String, required: true, trim: true },
    phone: { type: String, trim: true, default: "" },
    email: { type: String, trim: true, default: "" },
    address: { type: String, trim: true, default: "" },
    gstin: { type: String, trim: true, uppercase: true, default: "" },
    gstinVerified: { type: Boolean, default: false },
    contactPerson: { type: String, trim: true, default: "" },
    notes: { type: String, default: "" },
    isActive: { type: Boolean, default: true },
    totalPurchases: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

SupplierSchema.index({ name: 1 });
SupplierSchema.index({ gstin: 1 });
SupplierSchema.index({ phone: 1 });
SupplierSchema.index({ isActive: 1 });

const Supplier: Model<ISupplier> =
  mongoose.models.Supplier ||
  mongoose.model<ISupplier>("Supplier", SupplierSchema);

export default Supplier;

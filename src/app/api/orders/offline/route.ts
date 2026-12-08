import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { ZodError } from "zod";
import dbConnect from "@/lib/db";
import Bill from "@/models/Bill";
import Order from "@/models/Order";
import Product from "@/models/Product";
import Customer from "@/models/Customer";
import { getNextSequence } from "@/models/Counter";
import { offlineOrderCreateSchema } from "@/lib/validators/offline-order";
import { generateBillNumber } from "@/lib/utils";
import { auth } from "@/lib/auth";

export const dynamic = "force-dynamic";

/** Build denormalised product snapshot for bill + order */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function buildSnapshot(p: any, selectedSize?: string, selectedColor?: string) {
  return {
    _id: p._id,
    name: p.name,
    productCode: p.productCode,
    slug: p.slug,
    description: p.description,
    category: p.category,
    gender: p.gender,
    metalComposition: p.metalComposition,
    gemstoneComposition: p.gemstoneComposition,
    makingCharges: p.makingCharges,
    wastageCharges: p.wastageCharges,
    gstPercentage: p.gstPercentage,
    otherCharges: p.otherCharges,
    metalTotal: p.metalTotal,
    gemstoneTotal: p.gemstoneTotal,
    makingChargeAmount: p.makingChargeAmount,
    wastageChargeAmount: p.wastageChargeAmount,
    otherChargesTotal: p.otherChargesTotal,
    subtotal: p.subtotal,
    gstAmount: p.gstAmount,
    totalPrice: p.totalPrice,
    images: p.images,
    thumbnailImage: p.thumbnailImage,
    selectedSize,
    selectedColor,
  };
}

// POST /api/orders/offline — Admin creates in-store order + printable bill
export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id || session.user.accountType === "customer") {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    await dbConnect();
    const body = await request.json();
    const validated = offlineOrderCreateSchema.parse(body);

    const resolvedItems: Array<{
      productId: mongoose.Types.ObjectId;
      quantity: number;
      selectedSize?: string;
      selectedColor?: string;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      product: any;
      unitPrice: number;
      lineTotal: number;
      productSnapshot: Record<string, unknown>;
    }> = [];

    for (const item of validated.items) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const product = (await Product.findById(item.product)
        .populate("category", "name slug")
        .populate("metalComposition.metal", "name")
        .populate("gemstoneComposition.gemstone", "name")
        .lean()) as any;

      if (!product) {
        return NextResponse.json(
          { success: false, error: `Product not found: ${item.product}` },
          { status: 400 }
        );
      }

      if (product.isOutOfStock) {
        return NextResponse.json(
          {
            success: false,
            error: `"${product.name}" is out of stock`,
          },
          { status: 400 }
        );
      }

      if (!product.isActive) {
        return NextResponse.json(
          {
            success: false,
            error: `"${product.name}" is not available`,
          },
          { status: 400 }
        );
      }

      const unitPrice = product.totalPrice || 0;
      const lineTotal = unitPrice * item.quantity;
      const snapshot = buildSnapshot(
        product,
        item.selectedSize,
        item.selectedColor
      );

      resolvedItems.push({
        productId: product._id as mongoose.Types.ObjectId,
        quantity: item.quantity,
        selectedSize: item.selectedSize,
        selectedColor: item.selectedColor,
        product,
        unitPrice,
        lineTotal,
        productSnapshot: snapshot,
      });
    }

    const subtotal = resolvedItems.reduce((sum, i) => sum + i.lineTotal, 0);
    const discountAmount = validated.discount?.amount || 0;
    const computedFinal = Math.max(0, Math.round((subtotal - discountAmount) * 100) / 100);

    // Trust client finalAmount but clamp to computed when wildly off
    const finalAmount =
      Math.abs(validated.finalAmount - computedFinal) < 1
        ? validated.finalAmount
        : computedFinal;

    const amountPaid =
      validated.amountPaid !== undefined ? validated.amountPaid : finalAmount;
    const unpaidAmount = Math.max(0, finalAmount - amountPaid);

    const year = new Date().getFullYear();
    const [billSeq, orderSeq] = await Promise.all([
      getNextSequence("bill", "AJ", year),
      getNextSequence("order", "EJ", year),
    ]);
    const billNumber = generateBillNumber(year, billSeq);
    const orderNumber = `EJ-${year}-${String(orderSeq).padStart(4, "0")}`;

    const billItems = resolvedItems.map((i) => ({
      product: i.productId,
      quantity: i.quantity,
      selectedSize: i.selectedSize,
      selectedColor: i.selectedColor,
      productSnapshot: i.productSnapshot,
    }));

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const bill: any = await Bill.create({
      billNumber,
      product: resolvedItems[0].productId,
      customer: {
        name: validated.customer.name,
        phone: validated.customer.phone,
        email: validated.customer.email || undefined,
        address: validated.customer.address || undefined,
      },
      customerRef: validated.customerRef || undefined,
      productSnapshot: resolvedItems[0].productSnapshot,
      items: billItems,
      discount: validated.discount,
      finalAmount,
      amountPaid,
      paymentMode: validated.paymentMode,
      notes: validated.notes,
      generatedBy: session.user.id,
    });

    const categoryName = (p: { category?: { name?: string } | string | null }) => {
      if (p.category && typeof p.category === "object" && "name" in p.category) {
        return p.category.name || "";
      }
      return "";
    };

    const orderItems = resolvedItems.map((i) => ({
      product: i.productId,
      quantity: i.quantity,
      price: i.unitPrice,
      total: i.lineTotal,
      productSnapshot: {
        name: i.product.name,
        productCode: i.product.productCode,
        slug: i.product.slug,
        thumbnailImage: i.product.thumbnailImage || "",
        totalPrice: i.unitPrice,
        metalComposition: (i.product.metalComposition || []).map(
          (m: { variantName: string; weightInGrams: number }) => ({
            variantName: m.variantName,
            weightInGrams: m.weightInGrams,
          })
        ),
        category: categoryName(i.product),
        selectedSize: i.selectedSize,
        selectedColor: i.selectedColor,
      },
    }));

    const paymentFullySettled = unpaidAmount <= 0;
    const now = new Date();

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const order: any = await Order.create({
      orderNumber,
      items: orderItems,
      shippingAddress: {
        fullName: validated.customer.name,
        phone: validated.customer.phone,
        email: validated.customer.email || "",
        addressLine1: validated.customer.address || "In-store purchase",
        addressLine2: "",
        city: validated.customer.city || "Walk-in",
        state: validated.customer.state || "N/A",
        pincode: validated.customer.pincode || "000000",
        landmark: "",
      },
      payment: {
        method: validated.paymentMode,
        status: paymentFullySettled ? "verified" : amountPaid > 0 ? "received" : "pending",
        amount: amountPaid,
        paidAt: amountPaid > 0 ? now : undefined,
        notes: unpaidAmount > 0 ? `Unpaid balance: ₹${unpaidAmount}` : "Offline sale",
      },
      subtotal,
      shippingCharge: 0,
      discount: discountAmount,
      totalAmount: finalAmount,
      status: "delivered",
      source: "offline",
      bill: bill._id,
      notes: validated.notes || "",
      timeline: [
        {
          status: "delivered",
          message: `Offline order created — bill ${billNumber}`,
          timestamp: now,
          updatedBy: session.user.id,
        },
      ],
    });

    // Mark sold pieces out of stock
    if (validated.markOutOfStock !== false) {
      const productIds = [
        ...new Set(resolvedItems.map((i) => String(i.productId))),
      ];
      await Product.updateMany(
        { _id: { $in: productIds } },
        { $set: { isOutOfStock: true } }
      );
    }

    // Customer debt / purchase tracking (same as bills)
    let customerRecord = null;
    if (validated.customerRef) {
      customerRecord = await Customer.findById(validated.customerRef);
    }
    if (!customerRecord && validated.customer.phone) {
      customerRecord = await Customer.findOne({
        phone: validated.customer.phone,
      });
    }

    if (customerRecord) {
      const debtBefore = customerRecord.totalDebt;
      const debtAfter = debtBefore + unpaidAmount;

      customerRecord.totalDebt = debtAfter;
      customerRecord.totalPurchases += finalAmount;
      customerRecord.totalPaid += amountPaid;
      customerRecord.billCount += 1;
      customerRecord.name = validated.customer.name;
      if (validated.customer.email) customerRecord.email = validated.customer.email;
      if (validated.customer.address)
        customerRecord.address = validated.customer.address;

      customerRecord.paymentHistory.push({
        bill: bill._id,
        billNumber,
        billAmount: finalAmount,
        amountPaid,
        debtAdded: unpaidAmount,
        debtBefore,
        debtAfter,
        note:
          amountPaid >= finalAmount
            ? "Full payment — offline order"
            : amountPaid > 0
              ? `Partial payment — ₹${unpaidAmount} added to debt`
              : `No payment — ₹${unpaidAmount} added to debt`,
        date: now,
      });

      await customerRecord.save();
      bill.customerRef = customerRecord._id;
      await bill.save();
    } else {
      const newCustomer = await Customer.create({
        name: validated.customer.name,
        phone: validated.customer.phone,
        email: validated.customer.email || "",
        address: validated.customer.address || "",
        totalDebt: unpaidAmount,
        totalPurchases: finalAmount,
        totalPaid: amountPaid,
        billCount: 1,
        paymentHistory: [
          {
            bill: bill._id,
            billNumber,
            billAmount: finalAmount,
            amountPaid,
            debtAdded: unpaidAmount,
            debtBefore: 0,
            debtAfter: unpaidAmount,
            note:
              amountPaid >= finalAmount
                ? "Full payment — offline order (new customer)"
                : amountPaid > 0
                  ? `Partial payment — ₹${unpaidAmount} debt`
                  : `No payment — ₹${unpaidAmount} debt`,
            date: now,
          },
        ],
      });
      bill.customerRef = newCustomer._id;
      await bill.save();
    }

    return NextResponse.json(
      {
        success: true,
        data: {
          order,
          bill,
          orderId: order._id,
          billId: bill._id,
          orderNumber,
          billNumber,
        },
        message: `Offline order ${orderNumber} created — bill ${billNumber}`,
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json(
        {
          success: false,
          error: error.issues[0]?.message || "Validation failed",
          details: error.issues,
        },
        { status: 400 }
      );
    }
    console.error("POST /api/orders/offline error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to create offline order" },
      { status: 500 }
    );
  }
}

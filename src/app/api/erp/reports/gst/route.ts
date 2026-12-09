import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import Bill from "@/models/Bill";
import { auth } from "@/lib/auth";

export const dynamic = "force-dynamic";

function isAdmin(session: { user?: { accountType?: string; role?: string } } | null) {
  if (!session?.user) return false;
  if (session.user.accountType === "admin") return true;
  return session.user.role === "admin" || session.user.role === "super_admin";
}

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!isAdmin(session)) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }
    await dbConnect();
    const { searchParams } = new URL(request.url);
    const from = searchParams.get("from");
    const to = searchParams.get("to");

    const filter: Record<string, unknown> = {};
    if (from || to) {
      filter.createdAt = {};
      if (from) (filter.createdAt as Record<string, Date>).$gte = new Date(from);
      if (to) {
        const end = new Date(to);
        end.setHours(23, 59, 59, 999);
        (filter.createdAt as Record<string, Date>).$lte = end;
      }
    }

    const bills = await Bill.find(filter).sort({ createdAt: -1 }).lean();

    let taxableTotal = 0;
    let gstTotal = 0;
    let gstBillCount = 0;
    let nonGstBillCount = 0;
    let salesTotal = 0;

    const rows = bills.map((b) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const bill = b as any;
      const gstEnabled = bill.gstEnabled !== false;
      const taxable =
        bill.taxableAmount ??
        Math.max(0, (bill.finalAmount || 0) - (bill.gstAmount || 0));
      const gst = bill.gstAmount ?? 0;
      salesTotal += bill.finalAmount || 0;
      if (gstEnabled) {
        gstBillCount += 1;
        taxableTotal += taxable;
        gstTotal += gst;
      } else {
        nonGstBillCount += 1;
        taxableTotal += bill.finalAmount || 0;
      }
      return {
        billNumber: bill.billNumber,
        date: bill.createdAt,
        customerName: bill.customer?.name,
        customerGstin: bill.customer?.gstin || "",
        gstEnabled,
        gstPercentage: bill.gstPercentage ?? 0,
        taxableAmount: gstEnabled ? taxable : bill.finalAmount || 0,
        gstAmount: gstEnabled ? gst : 0,
        finalAmount: bill.finalAmount || 0,
      };
    });

    return NextResponse.json({
      success: true,
      data: {
        summary: {
          billCount: bills.length,
          gstBillCount,
          nonGstBillCount,
          taxableTotal: Math.round(taxableTotal * 100) / 100,
          gstTotal: Math.round(gstTotal * 100) / 100,
          salesTotal: Math.round(salesTotal * 100) / 100,
        },
        rows,
      },
    });
  } catch (error) {
    console.error("GET /api/erp/reports/gst error:", error);
    return NextResponse.json({ success: false, error: "Failed to load GST report" }, { status: 500 });
  }
}

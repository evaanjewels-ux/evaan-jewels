import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import Bill from "@/models/Bill";
import Order from "@/models/Order";
import Customer from "@/models/Customer";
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

    const dateFilter: Record<string, unknown> = {};
    if (from || to) {
      dateFilter.createdAt = {};
      if (from) (dateFilter.createdAt as Record<string, Date>).$gte = new Date(from);
      if (to) {
        const end = new Date(to);
        end.setHours(23, 59, 59, 999);
        (dateFilter.createdAt as Record<string, Date>).$lte = end;
      }
    }

    const [billAgg, paymentModes, onlineOrders, debtors] = await Promise.all([
      Bill.aggregate([
        { $match: dateFilter },
        {
          $group: {
            _id: null,
            sales: { $sum: "$finalAmount" },
            collected: { $sum: "$amountPaid" },
            billCount: { $sum: 1 },
          },
        },
      ]),
      Bill.aggregate([
        { $match: dateFilter },
        {
          $group: {
            _id: "$paymentMode",
            total: { $sum: "$amountPaid" },
            count: { $sum: 1 },
          },
        },
      ]),
      Order.aggregate([
        { $match: dateFilter },
        {
          $group: {
            _id: null,
            sales: { $sum: "$totalAmount" },
            count: { $sum: 1 },
          },
        },
      ]),
      Customer.aggregate([
        { $match: { totalDebt: { $gt: 0 } } },
        {
          $group: {
            _id: null,
            totalDebt: { $sum: "$totalDebt" },
            debtors: { $sum: 1 },
          },
        },
      ]),
    ]);

    const billSales = billAgg[0]?.sales || 0;
    const collected = billAgg[0]?.collected || 0;
    const outstandingOnBills = Math.max(0, billSales - collected);

    return NextResponse.json({
      success: true,
      data: {
        summary: {
          billSales: Math.round(billSales * 100) / 100,
          billCollected: Math.round(collected * 100) / 100,
          billOutstanding: Math.round(outstandingOnBills * 100) / 100,
          billCount: billAgg[0]?.billCount || 0,
          onlineOrderSales: Math.round((onlineOrders[0]?.sales || 0) * 100) / 100,
          onlineOrderCount: onlineOrders[0]?.count || 0,
          customerDebtTotal: Math.round((debtors[0]?.totalDebt || 0) * 100) / 100,
          debtorCount: debtors[0]?.debtors || 0,
        },
        paymentModes: paymentModes.map((p) => ({
          mode: p._id || "unknown",
          total: Math.round((p.total || 0) * 100) / 100,
          count: p.count,
        })),
      },
    });
  } catch (error) {
    console.error("GET /api/erp/reports/financial error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to load financial report" },
      { status: 500 }
    );
  }
}

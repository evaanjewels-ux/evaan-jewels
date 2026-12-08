import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import Designer from "@/models/Designer";
import DesignerWork from "@/models/DesignerWork";
import { auth } from "@/lib/auth";

export const dynamic = "force-dynamic";

function isAdmin(session: { user?: { accountType?: string; role?: string } } | null) {
  if (!session?.user) return false;
  if (session.user.accountType === "admin") return true;
  return session.user.role === "admin" || session.user.role === "super_admin";
}

// GET /api/designers/dashboard — summary stats for designer works
export async function GET() {
  try {
    const session = await auth();
    if (!isAdmin(session)) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();

    const [
      totalDesigners,
      activeDesigners,
      workByStatus,
      designerWorkload,
      recentCommissions,
      commissionAgg,
      recentWorks,
    ] = await Promise.all([
      Designer.countDocuments({}),
      Designer.countDocuments({ isActive: true }),
      DesignerWork.aggregate([
        { $group: { _id: "$status", count: { $sum: 1 } } },
      ]),
      DesignerWork.aggregate([
        {
          $match: {
            designer: { $ne: null },
            status: { $in: ["assigned", "in_progress", "draft"] },
          },
        },
        {
          $group: {
            _id: "$designer",
            activeWorks: { $sum: 1 },
            designerName: { $first: "$designerName" },
          },
        },
        { $sort: { activeWorks: -1 } },
        { $limit: 10 },
      ]),
      Designer.aggregate([
        { $unwind: "$commissions" },
        { $sort: { "commissions.date": -1 } },
        { $limit: 8 },
        {
          $project: {
            designerName: "$name",
            amount: "$commissions.amount",
            date: "$commissions.date",
            note: "$commissions.note",
            paymentMode: "$commissions.paymentMode",
            workNumber: "$commissions.workNumber",
          },
        },
      ]),
      Designer.aggregate([
        {
          $group: {
            _id: null,
            totalPaid: { $sum: "$totalCommissionPaid" },
          },
        },
      ]),
      DesignerWork.find({})
        .sort({ createdAt: -1 })
        .limit(8)
        .select("workNumber orderNumber designerName status createdAt items.productName")
        .lean(),
    ]);

    const statusMap: Record<string, number> = {
      draft: 0,
      assigned: 0,
      in_progress: 0,
      completed: 0,
      cancelled: 0,
    };
    for (const row of workByStatus) {
      statusMap[row._id] = row.count;
    }

    const totalWorks = Object.values(statusMap).reduce((a, b) => a + b, 0);
    const activeWorks =
      statusMap.draft + statusMap.assigned + statusMap.in_progress;

    return NextResponse.json({
      success: true,
      data: {
        totals: {
          designers: totalDesigners,
          activeDesigners,
          totalWorks,
          activeWorks,
          completedWorks: statusMap.completed,
          totalCommissionPaid: commissionAgg[0]?.totalPaid || 0,
        },
        workByStatus: statusMap,
        designerWorkload,
        recentCommissions,
        recentWorks,
      },
    });
  } catch (error) {
    console.error("GET /api/designers/dashboard error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to load designer dashboard" },
      { status: 500 }
    );
  }
}

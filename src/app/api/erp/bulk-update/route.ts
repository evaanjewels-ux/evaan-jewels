import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import Product from "@/models/Product";
import { auth } from "@/lib/auth";
import { z } from "zod";

export const dynamic = "force-dynamic";

function isAdmin(session: { user?: { accountType?: string; role?: string } } | null) {
  if (!session?.user) return false;
  if (session.user.accountType === "admin") return true;
  return session.user.role === "admin" || session.user.role === "super_admin";
}

const schema = z.object({
  productIds: z.array(z.string()).min(1),
  updates: z.object({
    isOutOfStock: z.boolean().optional(),
    isActive: z.boolean().optional(),
    isFeatured: z.boolean().optional(),
    gstPercentage: z.number().min(0).max(40).optional(),
  }),
});

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!isAdmin(session)) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }
    await dbConnect();
    const body = await request.json();
    const validated = schema.parse(body);

    if (Object.keys(validated.updates).length === 0) {
      return NextResponse.json(
        { success: false, error: "No updates provided" },
        { status: 400 }
      );
    }

    const result = await Product.updateMany(
      { _id: { $in: validated.productIds } },
      { $set: validated.updates }
    );

    return NextResponse.json({
      success: true,
      message: `Updated ${result.modifiedCount} products`,
      data: { matched: result.matchedCount, modified: result.modifiedCount },
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: error.issues[0]?.message || "Validation failed" },
        { status: 400 }
      );
    }
    console.error("POST /api/erp/bulk-update error:", error);
    return NextResponse.json({ success: false, error: "Bulk update failed" }, { status: 500 });
  }
}

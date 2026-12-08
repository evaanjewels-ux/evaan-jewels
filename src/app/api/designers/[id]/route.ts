import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";
import dbConnect from "@/lib/db";
import Designer from "@/models/Designer";
import DesignerWork from "@/models/DesignerWork";
import { designerUpdateSchema } from "@/lib/validators/designer";
import { auth } from "@/lib/auth";

export const dynamic = "force-dynamic";

interface RouteParams {
  params: Promise<{ id: string }>;
}

function isAdmin(session: { user?: { accountType?: string; role?: string } } | null) {
  if (!session?.user) return false;
  if (session.user.accountType === "admin") return true;
  return session.user.role === "admin" || session.user.role === "super_admin";
}

// GET /api/designers/:id
export async function GET(_request: NextRequest, { params }: RouteParams) {
  try {
    const session = await auth();
    if (!isAdmin(session)) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();
    const { id } = await params;

    const designer = await Designer.findById(id).lean();
    if (!designer) {
      return NextResponse.json({ success: false, error: "Designer not found" }, { status: 404 });
    }

    const works = await DesignerWork.find({ designer: id })
      .sort({ createdAt: -1 })
      .limit(50)
      .select("workNumber orderNumber status createdAt dueDate items.productName completedAt")
      .lean();

    return NextResponse.json({
      success: true,
      data: { ...designer, works },
    });
  } catch (error) {
    console.error("GET /api/designers/:id error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch designer" },
      { status: 500 }
    );
  }
}

// PATCH /api/designers/:id
export async function PATCH(request: NextRequest, { params }: RouteParams) {
  try {
    const session = await auth();
    if (!isAdmin(session)) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();
    const { id } = await params;
    const body = await request.json();
    const validated = designerUpdateSchema.parse(body);

    const designer = await Designer.findByIdAndUpdate(id, validated, {
      new: true,
      runValidators: true,
    });

    if (!designer) {
      return NextResponse.json({ success: false, error: "Designer not found" }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      data: designer,
      message: "Designer updated",
    });
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json(
        { success: false, error: error.issues[0]?.message || "Validation failed" },
        { status: 400 }
      );
    }
    console.error("PATCH /api/designers/:id error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to update designer" },
      { status: 500 }
    );
  }
}

// DELETE /api/designers/:id — soft deactivate
export async function DELETE(_request: NextRequest, { params }: RouteParams) {
  try {
    const session = await auth();
    if (!isAdmin(session)) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();
    const { id } = await params;

    const designer = await Designer.findByIdAndUpdate(
      id,
      { isActive: false },
      { new: true }
    );

    if (!designer) {
      return NextResponse.json({ success: false, error: "Designer not found" }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      message: "Designer deactivated",
    });
  } catch (error) {
    console.error("DELETE /api/designers/:id error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to deactivate designer" },
      { status: 500 }
    );
  }
}

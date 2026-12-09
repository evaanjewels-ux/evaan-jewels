import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";
import dbConnect from "@/lib/db";
import Supplier from "@/models/Supplier";
import { supplierUpdateSchema } from "@/lib/validators/supplier";
import { verifyGstin } from "@/lib/gstin";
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

export async function GET(_req: NextRequest, { params }: RouteParams) {
  try {
    const session = await auth();
    if (!isAdmin(session)) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }
    await dbConnect();
    const { id } = await params;
    const supplier = await Supplier.findById(id).lean();
    if (!supplier) {
      return NextResponse.json({ success: false, error: "Not found" }, { status: 404 });
    }
    return NextResponse.json({ success: true, data: supplier });
  } catch (error) {
    console.error("GET /api/suppliers/:id error:", error);
    return NextResponse.json({ success: false, error: "Failed to fetch" }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest, { params }: RouteParams) {
  try {
    const session = await auth();
    if (!isAdmin(session)) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }
    await dbConnect();
    const { id } = await params;
    const body = await request.json();
    const validated = supplierUpdateSchema.parse(body);

    const update: Record<string, unknown> = { ...validated };
    if (validated.gstin !== undefined) {
      if (!validated.gstin) {
        update.gstin = "";
        update.gstinVerified = false;
      } else {
        const check = verifyGstin(validated.gstin);
        if (!check.valid) {
          return NextResponse.json({ success: false, error: check.message }, { status: 400 });
        }
        update.gstin = check.normalized;
        update.gstinVerified = true;
      }
    }

    const supplier = await Supplier.findByIdAndUpdate(id, update, {
      new: true,
      runValidators: true,
    });
    if (!supplier) {
      return NextResponse.json({ success: false, error: "Not found" }, { status: 404 });
    }
    return NextResponse.json({ success: true, data: supplier, message: "Updated" });
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json(
        { success: false, error: error.issues[0]?.message || "Validation failed" },
        { status: 400 }
      );
    }
    console.error("PATCH /api/suppliers/:id error:", error);
    return NextResponse.json({ success: false, error: "Failed to update" }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: RouteParams) {
  try {
    const session = await auth();
    if (!isAdmin(session)) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }
    await dbConnect();
    const { id } = await params;
    const supplier = await Supplier.findByIdAndUpdate(id, { isActive: false }, { new: true });
    if (!supplier) {
      return NextResponse.json({ success: false, error: "Not found" }, { status: 404 });
    }
    return NextResponse.json({ success: true, message: "Supplier deactivated" });
  } catch (error) {
    console.error("DELETE /api/suppliers/:id error:", error);
    return NextResponse.json({ success: false, error: "Failed to delete" }, { status: 500 });
  }
}

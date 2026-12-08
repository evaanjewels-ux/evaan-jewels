import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";
import dbConnect from "@/lib/db";
import Designer from "@/models/Designer";
import { designerCommissionSchema } from "@/lib/validators/designer";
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

// POST /api/designers/:id/commissions — record commission paid
export async function POST(request: NextRequest, { params }: RouteParams) {
  try {
    const session = await auth();
    if (!isAdmin(session) || !session?.user?.id) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();
    const { id } = await params;
    const body = await request.json();
    const validated = designerCommissionSchema.parse(body);

    const designer = await Designer.findById(id);
    if (!designer) {
      return NextResponse.json({ success: false, error: "Designer not found" }, { status: 404 });
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    designer.commissions.push({
      amount: validated.amount,
      date: validated.date ? new Date(validated.date as string) : new Date(),
      note: validated.note || "",
      paymentMode: validated.paymentMode || "cash",
      workSheet: validated.workSheet || undefined,
      workNumber: validated.workNumber || "",
      recordedBy: session.user.id,
    } as any);
    designer.totalCommissionPaid += validated.amount;
    await designer.save();

    return NextResponse.json(
      {
        success: true,
        data: designer,
        message: `Commission of ₹${validated.amount} recorded`,
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json(
        { success: false, error: error.issues[0]?.message || "Validation failed" },
        { status: 400 }
      );
    }
    console.error("POST /api/designers/:id/commissions error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to record commission" },
      { status: 500 }
    );
  }
}

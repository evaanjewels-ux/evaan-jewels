import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";
import dbConnect from "@/lib/db";
import DesignerWork from "@/models/DesignerWork";
import Designer from "@/models/Designer";
import Order from "@/models/Order";
import { getNextSequence } from "@/models/Counter";
import { designerWorkCreateSchema } from "@/lib/validators/designer-work";
import { generateWorkNumber, orderItemToWorkItem } from "@/lib/designer-work";
import { auth } from "@/lib/auth";
import { ITEMS_PER_PAGE } from "@/constants";

export const dynamic = "force-dynamic";

function isAdmin(session: { user?: { accountType?: string; role?: string } } | null) {
  if (!session?.user) return false;
  if (session.user.accountType === "admin") return true;
  return session.user.role === "admin" || session.user.role === "super_admin";
}

// GET /api/designer-works
export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!isAdmin(session)) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get("page") || "1", 10);
    const limit = parseInt(searchParams.get("limit") || String(ITEMS_PER_PAGE), 10);
    const search = searchParams.get("search") || "";
    const status = searchParams.get("status") || "";
    const designerId = searchParams.get("designerId") || "";
    const orderId = searchParams.get("orderId") || "";

    const filter: Record<string, unknown> = {};
    if (search) {
      filter.$or = [
        { workNumber: { $regex: search, $options: "i" } },
        { orderNumber: { $regex: search, $options: "i" } },
        { designerName: { $regex: search, $options: "i" } },
        { "items.productName": { $regex: search, $options: "i" } },
        { "items.productCode": { $regex: search, $options: "i" } },
      ];
    }
    if (status) filter.status = status;
    if (designerId) filter.designer = designerId;
    if (orderId) filter.order = orderId;

    const skip = (page - 1) * limit;
    const [works, total] = await Promise.all([
      DesignerWork.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Math.min(limit, 100))
        .populate("designer", "name phone specialty")
        .lean(),
      DesignerWork.countDocuments(filter),
    ]);

    return NextResponse.json({
      success: true,
      data: works,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("GET /api/designer-works error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch designer works" },
      { status: 500 }
    );
  }
}

// POST /api/designer-works
export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!isAdmin(session) || !session?.user?.id) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();
    const body = await request.json();
    const validated = designerWorkCreateSchema.parse(body);

    const order = await Order.findById(validated.orderId).lean();
    if (!order) {
      return NextResponse.json({ success: false, error: "Order not found" }, { status: 404 });
    }

    let designerName = "";
    let designerId = validated.designerId || undefined;
    if (designerId) {
      const designer = await Designer.findById(designerId);
      if (!designer || !designer.isActive) {
        return NextResponse.json(
          { success: false, error: "Designer not found or inactive" },
          { status: 400 }
        );
      }
      designerName = designer.name;
    }

    // Prefer client-edited items; otherwise derive from order
    const items =
      validated.items && validated.items.length > 0
        ? validated.items
        : order.items.map(orderItemToWorkItem);

    const year = new Date().getFullYear();
    const seq = await getNextSequence("designer_work", "DW", year);
    const workNumber = generateWorkNumber(year, seq);

    const status =
      validated.status === "draft" && designerId
        ? "assigned"
        : validated.status || (designerId ? "assigned" : "draft");

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const work: any = await DesignerWork.create({
      workNumber,
      order: order._id,
      orderNumber: order.orderNumber,
      orderSource: order.source || "online",
      designer: designerId || undefined,
      designerName,
      status,
      items,
      designerNotes: validated.designerNotes || "",
      specialInstructions: validated.specialInstructions || "",
      dueDate: validated.dueDate ? new Date(validated.dueDate) : undefined,
      createdBy: session.user.id,
    });

    if (designerId) {
      await Designer.findByIdAndUpdate(designerId, {
        $inc: {
          workCount: 1,
          activeWorkCount: status === "completed" || status === "cancelled" ? 0 : 1,
        },
      });
    }

    return NextResponse.json(
      {
        success: true,
        data: work,
        message: `Designer work ${workNumber} created`,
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
    console.error("POST /api/designer-works error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to create designer work" },
      { status: 500 }
    );
  }
}

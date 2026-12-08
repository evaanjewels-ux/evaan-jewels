import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";
import dbConnect from "@/lib/db";
import Designer from "@/models/Designer";
import { designerCreateSchema } from "@/lib/validators/designer";
import { auth } from "@/lib/auth";
import { ITEMS_PER_PAGE } from "@/constants";

export const dynamic = "force-dynamic";

function isAdmin(session: { user?: { accountType?: string; role?: string } } | null) {
  if (!session?.user) return false;
  if (session.user.accountType === "admin") return true;
  return session.user.role === "admin" || session.user.role === "super_admin";
}

// GET /api/designers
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
    const activeOnly = searchParams.get("active") === "true";

    const filter: Record<string, unknown> = {};
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: "i" } },
        { phone: { $regex: search, $options: "i" } },
        { specialty: { $regex: search, $options: "i" } },
      ];
    }
    if (activeOnly) filter.isActive = true;

    const skip = (page - 1) * limit;
    const [designers, total] = await Promise.all([
      Designer.find(filter)
        .sort({ name: 1 })
        .skip(skip)
        .limit(Math.min(limit, 100))
        .lean(),
      Designer.countDocuments(filter),
    ]);

    return NextResponse.json({
      success: true,
      data: designers,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("GET /api/designers error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch designers" },
      { status: 500 }
    );
  }
}

// POST /api/designers
export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!isAdmin(session)) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();
    const body = await request.json();
    const validated = designerCreateSchema.parse(body);

    const designer = await Designer.create(validated);

    return NextResponse.json(
      { success: true, data: designer, message: "Designer created" },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json(
        { success: false, error: error.issues[0]?.message || "Validation failed" },
        { status: 400 }
      );
    }
    console.error("POST /api/designers error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to create designer" },
      { status: 500 }
    );
  }
}

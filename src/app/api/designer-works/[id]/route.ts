import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";
import dbConnect from "@/lib/db";
import DesignerWork from "@/models/DesignerWork";
import Designer from "@/models/Designer";
import { designerWorkUpdateSchema } from "@/lib/validators/designer-work";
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

function isActiveStatus(status: string) {
  return status === "draft" || status === "assigned" || status === "in_progress";
}

// GET /api/designer-works/:id
export async function GET(_request: NextRequest, { params }: RouteParams) {
  try {
    const session = await auth();
    if (!isAdmin(session)) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();
    const { id } = await params;

    const work = await DesignerWork.findById(id)
      .populate("designer", "name phone email specialty")
      .lean();

    if (!work) {
      return NextResponse.json({ success: false, error: "Work sheet not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: work });
  } catch (error) {
    console.error("GET /api/designer-works/:id error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch work sheet" },
      { status: 500 }
    );
  }
}

// PATCH /api/designer-works/:id
export async function PATCH(request: NextRequest, { params }: RouteParams) {
  try {
    const session = await auth();
    if (!isAdmin(session)) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();
    const { id } = await params;
    const body = await request.json();
    const validated = designerWorkUpdateSchema.parse(body);

    const work = await DesignerWork.findById(id);
    if (!work) {
      return NextResponse.json({ success: false, error: "Work sheet not found" }, { status: 404 });
    }

    const prevDesignerId = work.designer ? String(work.designer) : null;
    const prevStatus = work.status;
    const prevActive = isActiveStatus(prevStatus);

    if (validated.items) work.items = validated.items as typeof work.items;
    if (validated.designerNotes !== undefined) work.designerNotes = validated.designerNotes;
    if (validated.specialInstructions !== undefined) {
      work.specialInstructions = validated.specialInstructions;
    }
    if (validated.dueDate !== undefined) {
      work.dueDate = validated.dueDate ? new Date(validated.dueDate) : undefined;
    }

    // Designer reassignment
    if (validated.designerId !== undefined) {
      if (!validated.designerId) {
        work.designer = undefined;
        work.designerName = "";
      } else {
        const designer = await Designer.findById(validated.designerId);
        if (!designer) {
          return NextResponse.json(
            { success: false, error: "Designer not found" },
            { status: 400 }
          );
        }
        work.designer = designer._id;
        work.designerName = designer.name;
        if (work.status === "draft") work.status = "assigned";
      }
    }

    if (validated.status) {
      work.status = validated.status;
      if (validated.status === "completed" && !work.completedAt) {
        work.completedAt = new Date();
      }
      if (validated.status !== "completed") {
        work.completedAt = undefined;
      }
    }

    await work.save();

    const nextDesignerId = work.designer ? String(work.designer) : null;
    const nextActive = isActiveStatus(work.status);

    // Adjust designer counters
    if (prevDesignerId && prevDesignerId !== nextDesignerId) {
      await Designer.findByIdAndUpdate(prevDesignerId, {
        $inc: {
          workCount: -1,
          activeWorkCount: prevActive ? -1 : 0,
        },
      });
    }
    if (nextDesignerId && nextDesignerId !== prevDesignerId) {
      await Designer.findByIdAndUpdate(nextDesignerId, {
        $inc: {
          workCount: 1,
          activeWorkCount: nextActive ? 1 : 0,
        },
      });
    } else if (nextDesignerId && prevActive !== nextActive) {
      await Designer.findByIdAndUpdate(nextDesignerId, {
        $inc: { activeWorkCount: nextActive ? 1 : -1 },
      });
    }

    return NextResponse.json({
      success: true,
      data: work,
      message: "Work sheet updated",
    });
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json(
        { success: false, error: error.issues[0]?.message || "Validation failed" },
        { status: 400 }
      );
    }
    console.error("PATCH /api/designer-works/:id error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to update work sheet" },
      { status: 500 }
    );
  }
}

// DELETE /api/designer-works/:id
export async function DELETE(_request: NextRequest, { params }: RouteParams) {
  try {
    const session = await auth();
    if (!isAdmin(session)) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();
    const { id } = await params;
    const work = await DesignerWork.findById(id);
    if (!work) {
      return NextResponse.json({ success: false, error: "Work sheet not found" }, { status: 404 });
    }

    if (work.designer && isActiveStatus(work.status)) {
      await Designer.findByIdAndUpdate(work.designer, {
        $inc: { workCount: -1, activeWorkCount: -1 },
      });
    } else if (work.designer) {
      await Designer.findByIdAndUpdate(work.designer, {
        $inc: { workCount: -1 },
      });
    }

    await work.deleteOne();

    return NextResponse.json({ success: true, message: "Work sheet deleted" });
  } catch (error) {
    console.error("DELETE /api/designer-works/:id error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to delete work sheet" },
      { status: 500 }
    );
  }
}

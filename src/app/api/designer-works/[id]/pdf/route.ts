import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import DesignerWork from "@/models/DesignerWork";
import { generateDesignerWorkPDF } from "@/lib/designer-work-pdf";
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

// GET /api/designer-works/:id/pdf
export async function GET(_request: NextRequest, { params }: RouteParams) {
  try {
    const session = await auth();
    if (!isAdmin(session)) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();
    const { id } = await params;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const work = (await DesignerWork.findById(id).lean()) as any;
    if (!work) {
      return NextResponse.json({ success: false, error: "Work sheet not found" }, { status: 404 });
    }

    const pdfBuffer = await generateDesignerWorkPDF({
      workNumber: work.workNumber,
      orderNumber: work.orderNumber,
      orderSource: work.orderSource,
      designerName: work.designerName,
      status: work.status,
      createdAt: work.createdAt?.toString() || new Date().toISOString(),
      dueDate: work.dueDate?.toString(),
      designerNotes: work.designerNotes,
      specialInstructions: work.specialInstructions,
      items: (work.items || []).map(
        (item: {
          productName: string;
          productCode: string;
          quantity: number;
          category?: string;
          selectedSize?: string;
          selectedColor?: string;
          metals?: Array<{ metalName: string; variantName: string; weightInGrams: number }>;
          gemstones?: Array<{
            gemstoneName: string;
            variantName?: string;
            weightInCarats: number;
            quantity: number;
          }>;
          grossWeight?: number;
          netWeight?: number;
          itemNotes?: string;
        }) => ({
          productName: item.productName,
          productCode: item.productCode,
          quantity: item.quantity,
          category: item.category,
          selectedSize: item.selectedSize,
          selectedColor: item.selectedColor,
          metals: item.metals || [],
          gemstones: item.gemstones || [],
          grossWeight: item.grossWeight,
          netWeight: item.netWeight,
          itemNotes: item.itemNotes,
        })
      ),
    });

    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="${work.workNumber}.pdf"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("GET /api/designer-works/:id/pdf error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to generate PDF" },
      { status: 500 }
    );
  }
}

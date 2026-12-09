import { NextRequest, NextResponse } from "next/server";
import { verifyGstin } from "@/lib/gstin";
import { auth } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }
    const body = await request.json();
    const result = verifyGstin(String(body.gstin || ""));
    return NextResponse.json({
      success: result.valid,
      data: result,
      error: result.valid ? undefined : result.message,
    });
  } catch (error) {
    console.error("POST /api/erp/gstin/verify error:", error);
    return NextResponse.json({ success: false, error: "Verification failed" }, { status: 500 });
  }
}

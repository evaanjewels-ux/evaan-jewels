import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";
import dbConnect from "@/lib/db";
import { getErpSettings } from "@/models/ErpSettings";
import ErpSettings from "@/models/ErpSettings";
import { erpSettingsUpdateSchema } from "@/lib/validators/erp-settings";
import { auth } from "@/lib/auth";

export const dynamic = "force-dynamic";

function isAdmin(session: { user?: { accountType?: string; role?: string } } | null) {
  if (!session?.user) return false;
  if (session.user.accountType === "admin") return true;
  return session.user.role === "admin" || session.user.role === "super_admin";
}

export async function GET() {
  try {
    const session = await auth();
    if (!isAdmin(session)) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }
    await dbConnect();
    const settings = await getErpSettings();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const lean: any =
      typeof (settings as any).toObject === "function"
        ? (settings as any).toObject()
        : { ...settings };
    // Never expose full API key in UI — mask unless empty
    if (lean.smsApiKey) {
      lean.smsApiKey =
        lean.smsApiKey.length > 8
          ? `${lean.smsApiKey.slice(0, 4)}••••${lean.smsApiKey.slice(-4)}`
          : "••••••••";
    }
    return NextResponse.json({ success: true, data: lean });
  } catch (error) {
    console.error("GET /api/erp/settings error:", error);
    return NextResponse.json({ success: false, error: "Failed to load settings" }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const session = await auth();
    if (!isAdmin(session)) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }
    await dbConnect();
    const body = await request.json();
    const validated = erpSettingsUpdateSchema.parse(body);

    // Ignore masked key submissions
    if (
      validated.smsApiKey &&
      (validated.smsApiKey.includes("•") || validated.smsApiKey.includes("****"))
    ) {
      delete validated.smsApiKey;
    }

    const settings = await ErpSettings.findOneAndUpdate(
      { key: "erp" },
      { $set: validated },
      { upsert: true, new: true }
    );

    return NextResponse.json({
      success: true,
      data: settings,
      message: "ERP settings saved",
    });
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json(
        { success: false, error: error.issues[0]?.message || "Validation failed" },
        { status: 400 }
      );
    }
    console.error("PATCH /api/erp/settings error:", error);
    return NextResponse.json({ success: false, error: "Failed to save settings" }, { status: 500 });
  }
}

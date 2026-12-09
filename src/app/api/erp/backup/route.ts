import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import Product from "@/models/Product";
import Customer from "@/models/Customer";
import Supplier from "@/models/Supplier";
import Bill from "@/models/Bill";
import Order from "@/models/Order";
import Designer from "@/models/Designer";
import DesignerWork from "@/models/DesignerWork";
import ErpSettings, { getErpSettings } from "@/models/ErpSettings";
import { auth } from "@/lib/auth";

export const dynamic = "force-dynamic";

function isAdmin(session: { user?: { accountType?: string; role?: string } } | null) {
  if (!session?.user) return false;
  if (session.user.accountType === "admin") return true;
  return session.user.role === "admin" || session.user.role === "super_admin";
}

/** Download a JSON backup of core ERP collections */
export async function GET() {
  try {
    const session = await auth();
    if (!isAdmin(session)) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }
    await dbConnect();

    const [
      products,
      customers,
      suppliers,
      bills,
      orders,
      designers,
      designerWorks,
      erpSettings,
    ] = await Promise.all([
      Product.find({}).lean(),
      Customer.find({}).lean(),
      Supplier.find({}).lean(),
      Bill.find({}).lean(),
      Order.find({}).lean(),
      Designer.find({}).lean(),
      DesignerWork.find({}).lean(),
      getErpSettings(),
    ]);

    const payload = {
      exportedAt: new Date().toISOString(),
      app: "evaan-jewels-erp",
      collections: {
        products,
        customers,
        suppliers,
        bills,
        orders,
        designers,
        designerWorks,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        erpSettings:
          typeof (erpSettings as any).toObject === "function"
            ? (erpSettings as any).toObject()
            : erpSettings,
      },
    };

    await ErpSettings.findOneAndUpdate(
      { key: "erp" },
      { $set: { lastBackupAt: new Date() } },
      { upsert: true }
    );

    const body = JSON.stringify(payload, null, 2);
    const filename = `evaan-erp-backup-${new Date().toISOString().slice(0, 10)}.json`;

    return new NextResponse(body, {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("GET /api/erp/backup error:", error);
    return NextResponse.json({ success: false, error: "Backup failed" }, { status: 500 });
  }
}

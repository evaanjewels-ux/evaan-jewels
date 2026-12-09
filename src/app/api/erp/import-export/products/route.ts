import { NextRequest, NextResponse } from "next/server";
import ExcelJS from "exceljs";
import dbConnect from "@/lib/db";
import Product from "@/models/Product";
import { auth } from "@/lib/auth";

export const dynamic = "force-dynamic";

function isAdmin(session: { user?: { accountType?: string; role?: string } } | null) {
  if (!session?.user) return false;
  if (session.user.accountType === "admin") return true;
  return session.user.role === "admin" || session.user.role === "super_admin";
}

/** Export products to Excel */
export async function GET() {
  try {
    const session = await auth();
    if (!isAdmin(session)) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }
    await dbConnect();
    const products = await Product.find({})
      .populate("category", "name")
      .sort({ productCode: 1 })
      .lean();

    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet("Products");
    ws.columns = [
      { header: "productCode", key: "productCode", width: 16 },
      { header: "name", key: "name", width: 32 },
      { header: "category", key: "category", width: 18 },
      { header: "totalPrice", key: "totalPrice", width: 14 },
      { header: "gstPercentage", key: "gstPercentage", width: 14 },
      { header: "isOutOfStock", key: "isOutOfStock", width: 14 },
      { header: "isActive", key: "isActive", width: 10 },
      { header: "grossWeight", key: "grossWeight", width: 12 },
      { header: "netWeight", key: "netWeight", width: 12 },
    ];

    for (const p of products) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const prod = p as any;
      ws.addRow({
        productCode: prod.productCode,
        name: prod.name,
        category: prod.category?.name || "",
        totalPrice: prod.totalPrice,
        gstPercentage: prod.gstPercentage,
        isOutOfStock: prod.isOutOfStock ? "YES" : "NO",
        isActive: prod.isActive ? "YES" : "NO",
        grossWeight: prod.grossWeight,
        netWeight: prod.netWeight,
      });
    }

    const buffer = await wb.xlsx.writeBuffer();
    return new NextResponse(Buffer.from(buffer), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": 'attachment; filename="products-export.xlsx"',
      },
    });
  } catch (error) {
    console.error("GET products export error:", error);
    return NextResponse.json({ success: false, error: "Export failed" }, { status: 500 });
  }
}

/** Import / bulk-update products from Excel (match by productCode) */
export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!isAdmin(session)) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }
    await dbConnect();

    const form = await request.formData();
    const file = form.get("file");
    if (!file || !(file instanceof Blob)) {
      return NextResponse.json({ success: false, error: "Excel file required" }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const wb = new ExcelJS.Workbook();
    // exceljs typings expect ArrayBuffer-like
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await wb.xlsx.load(buffer as any);
    const ws = wb.worksheets[0];
    if (!ws) {
      return NextResponse.json({ success: false, error: "Empty workbook" }, { status: 400 });
    }

    const headerRow = ws.getRow(1);
    const headers: string[] = [];
    headerRow.eachCell((cell, col) => {
      headers[col] = String(cell.value || "").trim();
    });

    let updated = 0;
    let skipped = 0;

    for (let r = 2; r <= ws.rowCount; r++) {
      const row = ws.getRow(r);
      const record: Record<string, string> = {};
      headers.forEach((h, col) => {
        if (!h) return;
        const val = row.getCell(col).value;
        record[h] = val == null ? "" : String(typeof val === "object" && "text" in (val as object) ? (val as { text: string }).text : val);
      });

      const code = record.productCode?.trim();
      if (!code) {
        skipped += 1;
        continue;
      }

      const update: Record<string, unknown> = {};
      if (record.name) update.name = record.name;
      if (record.totalPrice) update.totalPrice = parseFloat(record.totalPrice) || 0;
      if (record.gstPercentage) update.gstPercentage = parseFloat(record.gstPercentage) || 0;
      if (record.isOutOfStock) {
        update.isOutOfStock = ["YES", "TRUE", "1"].includes(record.isOutOfStock.toUpperCase());
      }
      if (record.isActive) {
        update.isActive = ["YES", "TRUE", "1"].includes(record.isActive.toUpperCase());
      }
      if (record.grossWeight) update.grossWeight = parseFloat(record.grossWeight) || 0;
      if (record.netWeight) update.netWeight = parseFloat(record.netWeight) || 0;

      const result = await Product.findOneAndUpdate({ productCode: code }, { $set: update });
      if (result) updated += 1;
      else skipped += 1;
    }

    return NextResponse.json({
      success: true,
      message: `Updated ${updated} products (${skipped} skipped)`,
      data: { updated, skipped },
    });
  } catch (error) {
    console.error("POST products import error:", error);
    return NextResponse.json({ success: false, error: "Import failed" }, { status: 500 });
  }
}

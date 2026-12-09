import { NextRequest, NextResponse } from "next/server";
import ExcelJS from "exceljs";
import dbConnect from "@/lib/db";
import Customer from "@/models/Customer";
import Supplier from "@/models/Supplier";
import { verifyGstin } from "@/lib/gstin";
import { auth } from "@/lib/auth";

export const dynamic = "force-dynamic";

function isAdmin(session: { user?: { accountType?: string; role?: string } } | null) {
  if (!session?.user) return false;
  if (session.user.accountType === "admin") return true;
  return session.user.role === "admin" || session.user.role === "super_admin";
}

/** Export customers + suppliers ledgers */
export async function GET() {
  try {
    const session = await auth();
    if (!isAdmin(session)) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }
    await dbConnect();
    const [customers, suppliers] = await Promise.all([
      Customer.find({}).sort({ name: 1 }).lean(),
      Supplier.find({}).sort({ name: 1 }).lean(),
    ]);

    const wb = new ExcelJS.Workbook();
    const custSheet = wb.addWorksheet("Customers");
    custSheet.columns = [
      { header: "name", key: "name", width: 24 },
      { header: "phone", key: "phone", width: 14 },
      { header: "email", key: "email", width: 24 },
      { header: "address", key: "address", width: 32 },
      { header: "gstin", key: "gstin", width: 18 },
      { header: "totalDebt", key: "totalDebt", width: 12 },
      { header: "totalPurchases", key: "totalPurchases", width: 14 },
    ];
    for (const c of customers) {
      custSheet.addRow({
        name: c.name,
        phone: c.phone,
        email: c.email || "",
        address: c.address || "",
        gstin: c.gstin || "",
        totalDebt: c.totalDebt,
        totalPurchases: c.totalPurchases,
      });
    }

    const supSheet = wb.addWorksheet("Suppliers");
    supSheet.columns = [
      { header: "name", key: "name", width: 24 },
      { header: "phone", key: "phone", width: 14 },
      { header: "email", key: "email", width: 24 },
      { header: "address", key: "address", width: 32 },
      { header: "gstin", key: "gstin", width: 18 },
      { header: "contactPerson", key: "contactPerson", width: 18 },
    ];
    for (const s of suppliers) {
      supSheet.addRow({
        name: s.name,
        phone: s.phone || "",
        email: s.email || "",
        address: s.address || "",
        gstin: s.gstin || "",
        contactPerson: s.contactPerson || "",
      });
    }

    const buffer = await wb.xlsx.writeBuffer();
    return new NextResponse(Buffer.from(buffer), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": 'attachment; filename="ledgers-export.xlsx"',
      },
    });
  } catch (error) {
    console.error("GET ledgers export error:", error);
    return NextResponse.json({ success: false, error: "Export failed" }, { status: 500 });
  }
}

/** Import customers (sheet Customers) and/or suppliers (sheet Suppliers) */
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
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await wb.xlsx.load(buffer as any);

    let customersUpserted = 0;
    let suppliersUpserted = 0;

    const readSheet = (name: string) => {
      const ws = wb.getWorksheet(name) || wb.worksheets.find(
        (s) => s.name.toLowerCase() === name.toLowerCase()
      );
      return ws;
    };

    const parseRows = (ws: ExcelJS.Worksheet) => {
      const headerRow = ws.getRow(1);
      const headers: string[] = [];
      headerRow.eachCell((cell, col) => {
        headers[col] = String(cell.value || "").trim();
      });
      const rows: Record<string, string>[] = [];
      for (let r = 2; r <= ws.rowCount; r++) {
        const row = ws.getRow(r);
        const record: Record<string, string> = {};
        let empty = true;
        headers.forEach((h, col) => {
          if (!h) return;
          const val = row.getCell(col).value;
          const str =
            val == null
              ? ""
              : String(
                  typeof val === "object" && val && "text" in val
                    ? (val as { text: string }).text
                    : val
                );
          record[h] = str;
          if (str) empty = false;
        });
        if (!empty) rows.push(record);
      }
      return rows;
    };

    const custWs = readSheet("Customers") || wb.worksheets[0];
    if (custWs) {
      for (const record of parseRows(custWs)) {
        if (!record.name || !record.phone) continue;
        let gstin = record.gstin || "";
        let gstinVerified = false;
        if (gstin) {
          const check = verifyGstin(gstin);
          if (check.valid) {
            gstin = check.normalized;
            gstinVerified = true;
          } else {
            gstin = "";
          }
        }
        await Customer.findOneAndUpdate(
          { phone: record.phone },
          {
            $set: {
              name: record.name,
              email: record.email || "",
              address: record.address || "",
              gstin,
              gstinVerified,
            },
            $setOnInsert: {
              totalDebt: 0,
              totalPurchases: 0,
              totalPaid: 0,
              billCount: 0,
              paymentHistory: [],
              isActive: true,
            },
          },
          { upsert: true }
        );
        customersUpserted += 1;
      }
    }

    const supWs = readSheet("Suppliers");
    if (supWs) {
      for (const record of parseRows(supWs)) {
        if (!record.name) continue;
        let gstin = record.gstin || "";
        let gstinVerified = false;
        if (gstin) {
          const check = verifyGstin(gstin);
          if (check.valid) {
            gstin = check.normalized;
            gstinVerified = true;
          } else {
            gstin = "";
          }
        }
        const filter = record.phone
          ? { phone: record.phone }
          : { name: record.name };
        await Supplier.findOneAndUpdate(
          filter,
          {
            $set: {
              name: record.name,
              phone: record.phone || "",
              email: record.email || "",
              address: record.address || "",
              contactPerson: record.contactPerson || "",
              gstin,
              gstinVerified,
              isActive: true,
            },
          },
          { upsert: true }
        );
        suppliersUpserted += 1;
      }
    }

    return NextResponse.json({
      success: true,
      message: `Imported ${customersUpserted} customers, ${suppliersUpserted} suppliers`,
      data: { customersUpserted, suppliersUpserted },
    });
  } catch (error) {
    console.error("POST ledgers import error:", error);
    return NextResponse.json({ success: false, error: "Import failed" }, { status: 500 });
  }
}

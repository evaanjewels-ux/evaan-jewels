import PDFDocument from "pdfkit";
import { format } from "date-fns";

export interface DesignerWorkPDFItem {
  productName: string;
  productCode: string;
  quantity: number;
  category?: string;
  selectedSize?: string;
  selectedColor?: string;
  metals: Array<{ metalName: string; variantName: string; weightInGrams: number }>;
  gemstones: Array<{
    gemstoneName: string;
    variantName?: string;
    weightInCarats: number;
    quantity: number;
  }>;
  grossWeight?: number;
  netWeight?: number;
  itemNotes?: string;
}

export interface DesignerWorkPDFData {
  workNumber: string;
  orderNumber: string;
  orderSource?: string;
  designerName?: string;
  status: string;
  createdAt: string;
  dueDate?: string;
  designerNotes?: string;
  specialInstructions?: string;
  items: DesignerWorkPDFItem[];
}

const SHOP = {
  name: "Evaan Jewels",
  tagline: "Designer Work Order — Internal",
};

const STATUS_LABELS: Record<string, string> = {
  draft: "Draft",
  assigned: "Assigned",
  in_progress: "In Progress",
  completed: "Completed",
  cancelled: "Cancelled",
};

/**
 * Printable designer sheet — design / metal / weight only.
 * Intentionally omits customer details and pricing.
 */
export async function generateDesignerWorkPDF(
  data: DesignerWorkPDFData
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({
        size: "A4",
        margins: { top: 40, bottom: 40, left: 50, right: 50 },
      });

      const chunks: Uint8Array[] = [];
      doc.on("data", (chunk: Uint8Array) => chunks.push(chunk));
      doc.on("end", () => resolve(Buffer.concat(chunks)));
      doc.on("error", reject);

      const pageWidth = doc.page.width - 100;
      let y = 40;

      const ensureSpace = (needed: number) => {
        if (y + needed > 760) {
          doc.addPage();
          y = 50;
        }
      };

      // Header
      doc.rect(50, y, pageWidth, 3).fill("#B8860B");
      y += 10;

      doc.fontSize(20).font("Helvetica-Bold").fillColor("#1a1a1a");
      doc.text(SHOP.name, 50, y, { width: pageWidth, align: "center" });
      y += 26;

      doc.fontSize(11).font("Helvetica-Bold").fillColor("#B8860B");
      doc.text("DESIGNER WORK SHEET", 50, y, { width: pageWidth, align: "center" });
      y += 16;

      doc.fontSize(8).font("Helvetica").fillColor("#888888");
      doc.text(SHOP.tagline, 50, y, { width: pageWidth, align: "center" });
      y += 10;

      doc
        .fontSize(7)
        .fillColor("#aa4444")
        .text(
          "Confidential — for production use only. Do not include customer or pricing details on this sheet.",
          50,
          y,
          { width: pageWidth, align: "center" }
        );
      y += 16;

      doc.moveTo(50, y).lineTo(50 + pageWidth, y).strokeColor("#dddddd").lineWidth(0.5).stroke();
      y += 14;

      // Meta
      const created = data.createdAt
        ? format(new Date(data.createdAt), "dd MMM yyyy")
        : "—";
      const due = data.dueDate
        ? format(new Date(data.dueDate), "dd MMM yyyy")
        : "—";

      doc.fontSize(9).font("Helvetica-Bold").fillColor("#333333");
      doc.text("Work No:", 50, y);
      doc.font("Helvetica").text(data.workNumber, 120, y);
      doc.font("Helvetica-Bold").text("Order Ref:", 300, y);
      doc.font("Helvetica").text(data.orderNumber, 370, y);
      y += 14;

      doc.font("Helvetica-Bold").text("Designer:", 50, y);
      doc.font("Helvetica").text(data.designerName || "Unassigned", 120, y);
      doc.font("Helvetica-Bold").text("Status:", 300, y);
      doc.font("Helvetica").text(STATUS_LABELS[data.status] || data.status, 370, y);
      y += 14;

      doc.font("Helvetica-Bold").text("Created:", 50, y);
      doc.font("Helvetica").text(created, 120, y);
      doc.font("Helvetica-Bold").text("Due:", 300, y);
      doc.font("Helvetica").text(due, 370, y);
      y += 14;

      if (data.orderSource) {
        doc.font("Helvetica-Bold").text("Source:", 50, y);
        doc
          .font("Helvetica")
          .text(data.orderSource === "offline" ? "Offline / In-store" : "Online", 120, y);
        y += 14;
      }

      y += 6;

      // Items
      data.items.forEach((item, index) => {
        ensureSpace(120);

        doc.rect(50, y, pageWidth, 20).fill("#f5f0e6");
        doc.fontSize(10).font("Helvetica-Bold").fillColor("#1a1a1a");
        doc.text(
          `Item ${index + 1}: ${item.productName}`,
          58,
          y + 5,
          { width: pageWidth - 16 }
        );
        y += 26;

        doc.fontSize(9).font("Helvetica").fillColor("#333333");
        doc.font("Helvetica-Bold").text("Code:", 58, y);
        doc.font("Helvetica").text(item.productCode, 110, y);
        doc.font("Helvetica-Bold").text("Qty:", 280, y);
        doc.font("Helvetica").text(String(item.quantity), 310, y);
        if (item.category) {
          doc.font("Helvetica-Bold").text("Category:", 360, y);
          doc.font("Helvetica").text(item.category, 420, y, { width: 120 });
        }
        y += 14;

        if (item.selectedSize || item.selectedColor) {
          if (item.selectedSize) {
            doc.font("Helvetica-Bold").text("Size:", 58, y);
            doc.font("Helvetica").text(item.selectedSize, 110, y);
          }
          if (item.selectedColor) {
            doc.font("Helvetica-Bold").text("Colour:", 280, y);
            doc.font("Helvetica").text(item.selectedColor, 330, y);
          }
          y += 14;
        }

        // Metals
        ensureSpace(40);
        doc.font("Helvetica-Bold").fillColor("#B8860B").text("Metal configuration", 58, y);
        y += 13;
        doc.fillColor("#333333");

        if (!item.metals.length) {
          doc.font("Helvetica-Oblique").text("No metal details recorded", 58, y);
          y += 12;
        } else {
          item.metals.forEach((m) => {
            ensureSpace(14);
            doc
              .font("Helvetica")
              .text(
                `• ${m.metalName} — ${m.variantName} — ${m.weightInGrams} g`,
                58,
                y
              );
            y += 12;
          });
        }

        // Gemstones
        if (item.gemstones.length > 0) {
          ensureSpace(30);
          y += 4;
          doc.font("Helvetica-Bold").fillColor("#B8860B").text("Gemstones", 58, y);
          y += 13;
          doc.fillColor("#333333");
          item.gemstones.forEach((g) => {
            ensureSpace(14);
            const variant = g.variantName ? ` — ${g.variantName}` : "";
            doc
              .font("Helvetica")
              .text(
                `• ${g.gemstoneName}${variant} — ${g.weightInCarats} ct × ${g.quantity}`,
                58,
                y
              );
            y += 12;
          });
        }

        // Weights
        if (item.grossWeight || item.netWeight) {
          ensureSpace(16);
          y += 2;
          const parts: string[] = [];
          if (item.grossWeight) parts.push(`Gross: ${item.grossWeight} g`);
          if (item.netWeight) parts.push(`Net: ${item.netWeight} g`);
          doc.font("Helvetica-Bold").text("Weight:", 58, y);
          doc.font("Helvetica").text(parts.join("  |  "), 110, y);
          y += 12;
        }

        if (item.itemNotes) {
          ensureSpace(30);
          y += 2;
          doc.font("Helvetica-Bold").text("Item notes:", 58, y);
          y += 12;
          doc.font("Helvetica").text(item.itemNotes, 58, y, {
            width: pageWidth - 16,
          });
          y += doc.heightOfString(item.itemNotes, { width: pageWidth - 16 }) + 4;
        }

        y += 10;
        doc.moveTo(50, y).lineTo(50 + pageWidth, y).strokeColor("#eeeeee").lineWidth(0.5).stroke();
        y += 12;
      });

      // Designer notes
      if (data.designerNotes) {
        ensureSpace(50);
        doc.rect(50, y, pageWidth, 18).fill("#f5f5f5");
        doc.fontSize(10).font("Helvetica-Bold").fillColor("#333333");
        doc.text("Designer Notes", 58, y + 4);
        y += 24;
        doc.fontSize(9).font("Helvetica").fillColor("#333333");
        doc.text(data.designerNotes, 58, y, { width: pageWidth - 16 });
        y += doc.heightOfString(data.designerNotes, { width: pageWidth - 16 }) + 12;
      }

      if (data.specialInstructions) {
        ensureSpace(50);
        doc.rect(50, y, pageWidth, 18).fill("#f5f5f5");
        doc.fontSize(10).font("Helvetica-Bold").fillColor("#333333");
        doc.text("Special Instructions", 58, y + 4);
        y += 24;
        doc.fontSize(9).font("Helvetica").fillColor("#333333");
        doc.text(data.specialInstructions, 58, y, { width: pageWidth - 16 });
        y +=
          doc.heightOfString(data.specialInstructions, { width: pageWidth - 16 }) +
          12;
      }

      // Sign-off
      ensureSpace(80);
      y += 10;
      doc.fontSize(9).font("Helvetica").fillColor("#666666");
      doc.text("Designer acknowledgement", 50, y);
      y += 28;
      doc.text("Name: ________________________", 50, y);
      doc.text("Date: ______________", 300, y);
      y += 24;
      doc.text("Signature: ____________________", 50, y);

      // Footer
      const footerY = 800;
      doc
        .fontSize(7)
        .fillColor("#999999")
        .text(
          `${data.workNumber}  |  Order ${data.orderNumber}  |  No customer or price data`,
          50,
          footerY,
          { width: pageWidth, align: "center" }
        );

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}

"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Download, Upload } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader, CardTitle } from "@/components/ui/Card";
import { Breadcrumb } from "@/components/shared/Breadcrumb";

export default function ImportExportPage() {
  const [busy, setBusy] = useState<string | null>(null);

  const download = async (url: string, label: string) => {
    setBusy(label);
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error("Download failed");
      const blob = await res.blob();
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download =
        res.headers.get("Content-Disposition")?.match(/filename="(.+)"/)?.[1] ||
        `${label}.xlsx`;
      a.click();
      URL.revokeObjectURL(a.href);
      toast.success(`${label} exported`);
    } catch {
      toast.error(`Failed to export ${label}`);
    } finally {
      setBusy(null);
    }
  };

  const upload = async (url: string, file: File, label: string) => {
    setBusy(label);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch(url, { method: "POST", body: form });
      const data = await res.json();
      if (data.success) toast.success(data.message || "Import complete");
      else toast.error(data.error || "Import failed");
    } catch {
      toast.error(`Failed to import ${label}`);
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <Breadcrumb
        items={[
          { label: "Dashboard", href: "/admin/dashboard" },
          { label: "ERP", href: "/admin/erp" },
          { label: "Import / Export" },
        ]}
      />
      <div>
        <h1 className="text-2xl font-heading font-bold text-charcoal-700">
          Import / Export
        </h1>
        <p className="text-sm text-charcoal-400 mt-1">
          Excel import & export for inventory items and ledgers
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Products / Items</CardTitle>
        </CardHeader>
        <div className="px-4 pb-4 md:px-6 md:pb-6 flex flex-wrap gap-2">
          <Button
            variant="outline"
            disabled={!!busy}
            onClick={() => download("/api/erp/import-export/products", "Products")}
          >
            <Download size={16} />
            Export Excel
          </Button>
          <label className="inline-flex">
            <input
              type="file"
              accept=".xlsx,.xls"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) upload("/api/erp/import-export/products", file, "Products");
                e.target.value = "";
              }}
            />
            <Button
              variant="primary"
              disabled={!!busy}
              type="button"
              onClick={(e) => {
                (e.currentTarget.previousElementSibling as HTMLInputElement)?.click();
              }}
            >
              <Upload size={16} />
              Import / Bulk Update
            </Button>
          </label>
        </div>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Ledgers (Customers & Suppliers)</CardTitle>
        </CardHeader>
        <div className="px-4 pb-4 md:px-6 md:pb-6 flex flex-wrap gap-2">
          <Button
            variant="outline"
            disabled={!!busy}
            onClick={() => download("/api/erp/import-export/ledgers", "Ledgers")}
          >
            <Download size={16} />
            Export Excel
          </Button>
          <label className="inline-flex">
            <input
              type="file"
              accept=".xlsx,.xls"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) upload("/api/erp/import-export/ledgers", file, "Ledgers");
                e.target.value = "";
              }}
            />
            <Button
              variant="primary"
              disabled={!!busy}
              type="button"
              onClick={(e) => {
                (e.currentTarget.previousElementSibling as HTMLInputElement)?.click();
              }}
            >
              <Upload size={16} />
              Import Ledgers
            </Button>
          </label>
        </div>
        <p className="px-4 pb-4 md:px-6 text-xs text-charcoal-400">
          Use sheets named <strong>Customers</strong> and <strong>Suppliers</strong>. Match
          customers by phone; suppliers by phone or name.
        </p>
      </Card>
    </div>
  );
}

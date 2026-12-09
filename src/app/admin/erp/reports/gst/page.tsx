"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { Breadcrumb } from "@/components/shared/Breadcrumb";
import { formatCurrency, formatDate } from "@/lib/utils";

interface GstReport {
  summary: {
    billCount: number;
    gstBillCount: number;
    nonGstBillCount: number;
    taxableTotal: number;
    gstTotal: number;
    salesTotal: number;
  };
  rows: Array<{
    billNumber: string;
    date: string;
    customerName: string;
    customerGstin: string;
    gstEnabled: boolean;
    gstPercentage: number;
    taxableAmount: number;
    gstAmount: number;
    finalAmount: number;
  }>;
}

export default function GstReportPage() {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [data, setData] = useState<GstReport | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (from) params.set("from", from);
      if (to) params.set("to", to);
      const res = await fetch(`/api/erp/reports/gst?${params}`);
      const json = await res.json();
      if (json.success) setData(json.data);
      else toast.error(json.error || "Failed to load");
    } catch {
      toast.error("Failed to load GST report");
    } finally {
      setLoading(false);
    }
  }, [from, to]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-6">
      <Breadcrumb
        items={[
          { label: "Dashboard", href: "/admin/dashboard" },
          { label: "ERP", href: "/admin/erp" },
          { label: "GST Reports" },
        ]}
      />
      <div>
        <h1 className="text-2xl font-heading font-bold text-charcoal-700">GST Reports</h1>
        <p className="text-sm text-charcoal-400 mt-1">
          Taxable sales, GST collected and bill-wise summary
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <input
          type="date"
          value={from}
          onChange={(e) => setFrom(e.target.value)}
          className="h-10 rounded-xl border border-charcoal-200 px-3 text-sm"
        />
        <input
          type="date"
          value={to}
          onChange={(e) => setTo(e.target.value)}
          className="h-10 rounded-xl border border-charcoal-200 px-3 text-sm"
        />
      </div>

      {loading || !data ? (
        <Skeleton className="h-40 w-full" />
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="p-4">
              <p className="text-xs text-charcoal-400">Total sales</p>
              <p className="text-xl font-bold text-charcoal-700">
                {formatCurrency(data.summary.salesTotal)}
              </p>
            </Card>
            <Card className="p-4">
              <p className="text-xs text-charcoal-400">Taxable</p>
              <p className="text-xl font-bold text-charcoal-700">
                {formatCurrency(data.summary.taxableTotal)}
              </p>
            </Card>
            <Card className="p-4">
              <p className="text-xs text-charcoal-400">GST collected</p>
              <p className="text-xl font-bold text-gold-700">
                {formatCurrency(data.summary.gstTotal)}
              </p>
            </Card>
            <Card className="p-4">
              <p className="text-xs text-charcoal-400">GST / Non-GST bills</p>
              <p className="text-xl font-bold text-charcoal-700">
                {data.summary.gstBillCount} / {data.summary.nonGstBillCount}
              </p>
            </Card>
          </div>

          <Card className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-charcoal-100 text-left text-xs text-charcoal-400">
                  <th className="p-3">Bill</th>
                  <th className="p-3">Date</th>
                  <th className="p-3">Customer</th>
                  <th className="p-3">GSTIN</th>
                  <th className="p-3 text-right">Taxable</th>
                  <th className="p-3 text-right">GST</th>
                  <th className="p-3 text-right">Total</th>
                </tr>
              </thead>
              <tbody>
                {data.rows.map((r) => (
                  <tr key={r.billNumber} className="border-b border-charcoal-50">
                    <td className="p-3 font-mono">{r.billNumber}</td>
                    <td className="p-3">{formatDate(r.date)}</td>
                    <td className="p-3">{r.customerName}</td>
                    <td className="p-3 font-mono text-xs">{r.customerGstin || "—"}</td>
                    <td className="p-3 text-right">{formatCurrency(r.taxableAmount)}</td>
                    <td className="p-3 text-right">
                      {r.gstEnabled ? formatCurrency(r.gstAmount) : "Non-GST"}
                    </td>
                    <td className="p-3 text-right font-medium">
                      {formatCurrency(r.finalAmount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!data.rows.length && (
              <p className="p-6 text-center text-sm text-charcoal-400">No bills in range</p>
            )}
          </Card>
        </>
      )}
    </div>
  );
}

"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { Breadcrumb } from "@/components/shared/Breadcrumb";
import { formatCurrency } from "@/lib/utils";

interface FinancialReport {
  summary: {
    billSales: number;
    billCollected: number;
    billOutstanding: number;
    billCount: number;
    onlineOrderSales: number;
    onlineOrderCount: number;
    customerDebtTotal: number;
    debtorCount: number;
  };
  paymentModes: Array<{ mode: string; total: number; count: number }>;
}

export default function FinancialReportPage() {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [data, setData] = useState<FinancialReport | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (from) params.set("from", from);
      if (to) params.set("to", to);
      const res = await fetch(`/api/erp/reports/financial?${params}`);
      const json = await res.json();
      if (json.success) setData(json.data);
      else toast.error(json.error || "Failed to load");
    } catch {
      toast.error("Failed to load financial report");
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
          { label: "Financial Reports" },
        ]}
      />
      <div>
        <h1 className="text-2xl font-heading font-bold text-charcoal-700">
          Financial Reports
        </h1>
        <p className="text-sm text-charcoal-400 mt-1">
          Sales, collections, dues and payment-mode breakdown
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
              <p className="text-xs text-charcoal-400">Bill sales</p>
              <p className="text-xl font-bold">{formatCurrency(data.summary.billSales)}</p>
              <p className="text-xs text-charcoal-400">{data.summary.billCount} bills</p>
            </Card>
            <Card className="p-4">
              <p className="text-xs text-charcoal-400">Collected</p>
              <p className="text-xl font-bold text-emerald-700">
                {formatCurrency(data.summary.billCollected)}
              </p>
            </Card>
            <Card className="p-4">
              <p className="text-xs text-charcoal-400">Bill outstanding</p>
              <p className="text-xl font-bold text-amber-700">
                {formatCurrency(data.summary.billOutstanding)}
              </p>
            </Card>
            <Card className="p-4">
              <p className="text-xs text-charcoal-400">Customer debt book</p>
              <p className="text-xl font-bold text-rose-700">
                {formatCurrency(data.summary.customerDebtTotal)}
              </p>
              <p className="text-xs text-charcoal-400">
                {data.summary.debtorCount} debtors
              </p>
            </Card>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Card className="p-4">
              <p className="text-xs text-charcoal-400 mb-1">Online orders</p>
              <p className="text-xl font-bold">
                {formatCurrency(data.summary.onlineOrderSales)}
              </p>
              <p className="text-xs text-charcoal-400">
                {data.summary.onlineOrderCount} orders
              </p>
            </Card>
            <Card className="p-4">
              <p className="text-sm font-semibold text-charcoal-700 mb-3">
                Payment modes (bills)
              </p>
              <ul className="space-y-2">
                {data.paymentModes.map((p) => (
                  <li key={p.mode} className="flex justify-between text-sm">
                    <span className="capitalize text-charcoal-600">
                      {String(p.mode).replace("_", " ")} ({p.count})
                    </span>
                    <span className="font-mono">{formatCurrency(p.total)}</span>
                  </li>
                ))}
                {!data.paymentModes.length && (
                  <li className="text-sm text-charcoal-400">No payments in range</li>
                )}
              </ul>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}

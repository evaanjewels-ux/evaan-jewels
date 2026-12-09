"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Card, CardHeader, CardTitle } from "@/components/ui/Card";
import { SearchBar } from "@/components/ui/SearchBar";
import { Skeleton } from "@/components/ui/Skeleton";
import { Breadcrumb } from "@/components/shared/Breadcrumb";
import { formatCurrency } from "@/lib/utils";

interface ProductRow {
  _id: string;
  name: string;
  productCode: string;
  totalPrice: number;
  isOutOfStock: boolean;
  isActive: boolean;
  gstPercentage?: number;
}

export default function BulkUpdatePage() {
  const [products, setProducts] = useState<ProductRow[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [gstPercentage, setGstPercentage] = useState("");
  const [isOutOfStock, setIsOutOfStock] = useState<"" | "true" | "false">("");
  const [isActive, setIsActive] = useState<"" | "true" | "false">("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ limit: "100" });
      if (search) params.set("search", search);
      const res = await fetch(`/api/products?${params}`);
      const data = await res.json();
      if (data.success) setProducts(data.data);
    } catch {
      toast.error("Failed to load products");
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    load();
  }, [load]);

  const toggle = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleAll = () => {
    if (selected.size === products.length) setSelected(new Set());
    else setSelected(new Set(products.map((p) => p._id)));
  };

  const apply = async () => {
    if (!selected.size) {
      toast.error("Select at least one product");
      return;
    }
    const updates: Record<string, unknown> = {};
    if (gstPercentage !== "") updates.gstPercentage = parseFloat(gstPercentage) || 0;
    if (isOutOfStock !== "") updates.isOutOfStock = isOutOfStock === "true";
    if (isActive !== "") updates.isActive = isActive === "true";
    if (!Object.keys(updates).length) {
      toast.error("Choose at least one field to update");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/erp/bulk-update", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productIds: [...selected],
          updates,
        }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success(data.message);
        setSelected(new Set());
        load();
      } else toast.error(data.error || "Update failed");
    } catch {
      toast.error("Update failed");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <Breadcrumb
        items={[
          { label: "Dashboard", href: "/admin/dashboard" },
          { label: "ERP", href: "/admin/erp" },
          { label: "Bulk Update" },
        ]}
      />
      <div>
        <h1 className="text-2xl font-heading font-bold text-charcoal-700">
          Bulk Item Update
        </h1>
        <p className="text-sm text-charcoal-400 mt-1">
          Select products and update stock, active status or GST % together
        </p>
      </div>

      <Card className="p-4 space-y-3">
        <div className="grid gap-3 sm:grid-cols-4">
          <Input
            label="GST %"
            type="number"
            placeholder="Leave blank to skip"
            value={gstPercentage}
            onChange={(e) => setGstPercentage(e.target.value)}
          />
          <div>
            <label className="mb-1.5 block text-sm font-medium text-charcoal-600">
              Out of stock
            </label>
            <select
              className="h-11 w-full rounded-lg border border-charcoal-200 px-3 text-sm"
              value={isOutOfStock}
              onChange={(e) => setIsOutOfStock(e.target.value as "" | "true" | "false")}
            >
              <option value="">Skip</option>
              <option value="true">Mark out of stock</option>
              <option value="false">Mark in stock</option>
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-charcoal-600">
              Active
            </label>
            <select
              className="h-11 w-full rounded-lg border border-charcoal-200 px-3 text-sm"
              value={isActive}
              onChange={(e) => setIsActive(e.target.value as "" | "true" | "false")}
            >
              <option value="">Skip</option>
              <option value="true">Activate</option>
              <option value="false">Deactivate</option>
            </select>
          </div>
          <div className="flex items-end">
            <Button
              variant="primary"
              className="w-full"
              disabled={saving}
              onClick={apply}
            >
              {saving ? "Updating…" : `Update ${selected.size} items`}
            </Button>
          </div>
        </div>
      </Card>

      <SearchBar value={search} onChange={setSearch} placeholder="Search products…" />

      {loading ? (
        <Skeleton className="h-40 w-full" />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between text-base">
              <span>Products</span>
              <button
                type="button"
                onClick={toggleAll}
                className="text-xs text-gold-600 hover:underline"
              >
                {selected.size === products.length ? "Clear all" : "Select all"}
              </button>
            </CardTitle>
          </CardHeader>
          <div className="divide-y divide-charcoal-100 max-h-[28rem] overflow-y-auto">
            {products.map((p) => (
              <label
                key={p._id}
                className="flex items-center gap-3 px-4 py-3 hover:bg-charcoal-50 cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={selected.has(p._id)}
                  onChange={() => toggle(p._id)}
                  className="accent-gold-500"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-charcoal-700 truncate">{p.name}</p>
                  <p className="text-xs font-mono text-charcoal-400">{p.productCode}</p>
                </div>
                <div className="text-right text-xs text-charcoal-500">
                  <p>{formatCurrency(p.totalPrice)}</p>
                  <p>
                    GST {p.gstPercentage ?? 3}% ·{" "}
                    {p.isOutOfStock ? "OOS" : "In stock"}
                  </p>
                </div>
              </label>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}

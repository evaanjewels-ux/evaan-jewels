"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Plus, Search, Truck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Skeleton } from "@/components/ui/Skeleton";
import { EmptyState } from "@/components/ui/EmptyState";
import { SearchBar } from "@/components/ui/SearchBar";
import { Breadcrumb } from "@/components/shared/Breadcrumb";

interface Supplier {
  _id: string;
  name: string;
  phone?: string;
  email?: string;
  gstin?: string;
  gstinVerified?: boolean;
  isActive: boolean;
  contactPerson?: string;
}

export default function SuppliersPage() {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [search, setSearch] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  const load = useCallback(async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams({ limit: "100" });
      if (search) params.set("search", search);
      const res = await fetch(`/api/suppliers?${params}`);
      const data = await res.json();
      if (data.success) setSuppliers(data.data);
      else toast.error(data.error || "Failed to load");
    } catch {
      toast.error("Failed to load suppliers");
    } finally {
      setIsLoading(false);
    }
  }, [search]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-6">
      <Breadcrumb
        items={[
          { label: "Dashboard", href: "/admin/dashboard" },
          { label: "ERP", href: "/admin/erp" },
          { label: "Suppliers" },
        ]}
      />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-heading font-bold text-charcoal-700">Suppliers</h1>
          <p className="text-sm text-charcoal-400 mt-1">
            Unlimited supplier ledger with GSTIN verification
          </p>
        </div>
        <Link href="/admin/erp/suppliers/new">
          <Button variant="primary">
            <Plus size={16} />
            Add Supplier
          </Button>
        </Link>
      </div>

      <SearchBar value={search} onChange={setSearch} placeholder="Search name, phone, GSTIN…" />

      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-16 rounded-xl" />
          ))}
        </div>
      ) : suppliers.length === 0 ? (
        <EmptyState
          icon={search ? Search : Truck}
          title="No suppliers yet"
          description="Add suppliers to track purchases & GSTIN"
          action={
            <Link href="/admin/erp/suppliers/new">
              <Button variant="primary">
                <Plus size={16} />
                Add Supplier
              </Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-2">
          {suppliers.map((s) => (
            <Card key={s._id} className="p-4">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-medium text-charcoal-700">{s.name}</p>
                    <Badge variant={s.isActive ? "success" : "error"} size="sm">
                      {s.isActive ? "Active" : "Inactive"}
                    </Badge>
                    {s.gstinVerified && (
                      <Badge variant="info" size="sm">
                        GSTIN verified
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-charcoal-400 mt-0.5">
                    {s.phone || "No phone"}
                    {s.gstin ? ` · ${s.gstin}` : ""}
                    {s.contactPerson ? ` · ${s.contactPerson}` : ""}
                  </p>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

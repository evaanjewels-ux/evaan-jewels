"use client";

import { useCallback, useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Plus, Trash2, Search } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { Select } from "@/components/ui/Select";
import { Card, CardHeader, CardTitle } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { Breadcrumb } from "@/components/shared/Breadcrumb";
import {
  mapOrderItemToWorkItem,
  type OrderItemLike,
  type WorkItemMapped,
} from "@/lib/designer-work-map";

interface DesignerOption {
  _id: string;
  name: string;
  specialty?: string;
}

type WorkItemForm = WorkItemMapped & {
  grossWeight?: number;
  netWeight?: number;
};

interface OrderOption {
  _id: string;
  orderNumber: string;
  source?: string;
  items: OrderItemLike[];
  shippingAddress?: { fullName: string };
}

function NewDesignerWorkInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const presetOrderId = searchParams.get("orderId") || "";

  const [orderSearch, setOrderSearch] = useState("");
  const [orderResults, setOrderResults] = useState<OrderOption[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<OrderOption | null>(null);
  const [designers, setDesigners] = useState<DesignerOption[]>([]);
  const [designerId, setDesignerId] = useState("");
  const [items, setItems] = useState<WorkItemForm[]>([]);
  const [designerNotes, setDesignerNotes] = useState("");
  const [specialInstructions, setSpecialInstructions] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingOrder, setIsLoadingOrder] = useState(false);

  useEffect(() => {
    fetch("/api/designers?active=true&limit=100")
      .then((r) => r.json())
      .then((d) => {
        if (d.success) setDesigners(d.data);
      })
      .catch(() => undefined);
  }, []);

  const loadOrder = useCallback(async (orderId: string) => {
    setIsLoadingOrder(true);
    try {
      const res = await fetch(`/api/orders/${orderId}`);
      const data = await res.json();
      if (data.success) {
        const order = data.data as OrderOption;
        setSelectedOrder(order);
        setItems(order.items.map((item) => mapOrderItemToWorkItem(item)));
        setOrderResults([]);
        setOrderSearch("");
      } else {
        toast.error("Order not found");
      }
    } catch {
      toast.error("Failed to load order");
    } finally {
      setIsLoadingOrder(false);
    }
  }, []);

  useEffect(() => {
    if (presetOrderId) loadOrder(presetOrderId);
  }, [presetOrderId, loadOrder]);

  useEffect(() => {
    if (!orderSearch || orderSearch.length < 2 || selectedOrder) {
      setOrderResults([]);
      return;
    }
    const t = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/orders?search=${encodeURIComponent(orderSearch)}&limit=8`
        );
        const data = await res.json();
        if (data.success) setOrderResults(data.data);
      } catch {
        setOrderResults([]);
      }
    }, 300);
    return () => clearTimeout(t);
  }, [orderSearch, selectedOrder]);

  const updateItem = (index: number, patch: Partial<WorkItemForm>) => {
    setItems((prev) => prev.map((it, i) => (i === index ? { ...it, ...patch } : it)));
  };

  const updateMetal = (
    itemIndex: number,
    metalIndex: number,
    patch: Partial<WorkItemForm["metals"][0]>
  ) => {
    setItems((prev) =>
      prev.map((it, i) => {
        if (i !== itemIndex) return it;
        const metals = it.metals.map((m, mi) =>
          mi === metalIndex ? { ...m, ...patch } : m
        );
        return { ...it, metals };
      })
    );
  };

  const addMetal = (itemIndex: number) => {
    setItems((prev) =>
      prev.map((it, i) =>
        i === itemIndex
          ? {
              ...it,
              metals: [
                ...it.metals,
                { metalName: "Gold", variantName: "22K", weightInGrams: 0 },
              ],
            }
          : it
      )
    );
  };

  const removeMetal = (itemIndex: number, metalIndex: number) => {
    setItems((prev) =>
      prev.map((it, i) =>
        i === itemIndex
          ? { ...it, metals: it.metals.filter((_, mi) => mi !== metalIndex) }
          : it
      )
    );
  };

  const onSubmit = async () => {
    if (!selectedOrder) {
      toast.error("Select an order first");
      return;
    }
    if (!items.length) {
      toast.error("Add at least one design item");
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/designer-works", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: selectedOrder._id,
          designerId: designerId || undefined,
          items,
          designerNotes,
          specialInstructions,
          dueDate: dueDate || undefined,
          status: designerId ? "assigned" : "draft",
        }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success(data.message || "Work sheet created");
        router.push(`/admin/designer-works/${data.data._id}`);
      } else {
        toast.error(data.error || "Failed to create work sheet");
      }
    } catch {
      toast.error("Failed to create work sheet");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <Breadcrumb
        items={[
          { label: "Dashboard", href: "/admin/dashboard" },
          { label: "Designers", href: "/admin/designers" },
          { label: "Work Sheets", href: "/admin/designer-works" },
          { label: "New" },
        ]}
      />

      <div>
        <h1 className="text-2xl font-heading font-bold text-charcoal-700">
          New Designer Work Sheet
        </h1>
        <p className="text-sm text-charcoal-400 mt-1">
          Capture design, metal & weight requirements. Customer details and prices are never
          included on the printable sheet.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          {/* Order picker */}
          <Card>
            <CardHeader>
              <CardTitle>Source order</CardTitle>
            </CardHeader>
            <div className="px-4 pb-4 md:px-6 md:pb-6 space-y-3">
              {selectedOrder ? (
                <div className="flex items-center justify-between rounded-xl border border-gold-200 bg-gold-50/40 p-3">
                  <div>
                    <p className="font-mono font-semibold text-charcoal-700">
                      {selectedOrder.orderNumber}
                    </p>
                    <p className="text-xs text-charcoal-400">
                      {selectedOrder.source === "offline" ? "Offline" : "Online"} order
                      {selectedOrder.shippingAddress?.fullName
                        ? ` · (customer hidden on print)`
                        : ""}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setSelectedOrder(null);
                      setItems([]);
                    }}
                  >
                    Change
                  </Button>
                </div>
              ) : (
                <div className="relative">
                  <Search
                    size={16}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-charcoal-400"
                  />
                  <input
                    type="text"
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    placeholder="Search order number, phone, or name…"
                    className="w-full h-11 pl-9 pr-4 rounded-xl border border-charcoal-200 text-sm focus:outline-none focus:ring-2 focus:ring-gold-500"
                  />
                  {orderResults.length > 0 && (
                    <div className="absolute z-10 top-full left-0 right-0 mt-1 bg-white border border-charcoal-100 rounded-xl shadow-lg max-h-60 overflow-y-auto">
                      {orderResults.map((o) => (
                        <button
                          key={o._id}
                          type="button"
                          onClick={() => loadOrder(o._id)}
                          className="w-full text-left px-4 py-3 hover:bg-gold-50 border-b border-charcoal-50 last:border-0"
                        >
                          <p className="text-sm font-mono font-medium text-charcoal-700">
                            {o.orderNumber}
                          </p>
                          <p className="text-xs text-charcoal-400">
                            {o.source === "offline" ? "Offline" : "Online"} ·{" "}
                            {o.items?.length || 0} item(s)
                          </p>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
              {isLoadingOrder && <Skeleton className="h-16 w-full" />}
            </div>
          </Card>

          {/* Design items */}
          {items.map((item, index) => (
            <Card key={index}>
              <CardHeader>
                <CardTitle className="text-base">
                  Design item {index + 1}: {item.productName || "Untitled"}
                </CardTitle>
              </CardHeader>
              <div className="px-4 pb-4 md:px-6 md:pb-6 space-y-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <Input
                    label="Design / Product name"
                    value={item.productName}
                    onChange={(e) => updateItem(index, { productName: e.target.value })}
                  />
                  <Input
                    label="Product code"
                    value={item.productCode}
                    onChange={(e) => updateItem(index, { productCode: e.target.value })}
                  />
                  <Input
                    label="Quantity"
                    type="number"
                    min={1}
                    value={item.quantity}
                    onChange={(e) =>
                      updateItem(index, { quantity: parseInt(e.target.value) || 1 })
                    }
                  />
                  <Input
                    label="Category"
                    value={item.category}
                    onChange={(e) => updateItem(index, { category: e.target.value })}
                  />
                  <Input
                    label="Size"
                    value={item.selectedSize}
                    onChange={(e) => updateItem(index, { selectedSize: e.target.value })}
                  />
                  <Input
                    label="Colour"
                    value={item.selectedColor}
                    onChange={(e) => updateItem(index, { selectedColor: e.target.value })}
                  />
                  <Input
                    label="Gross weight (g)"
                    type="number"
                    step="0.01"
                    value={item.grossWeight ?? ""}
                    onChange={(e) =>
                      updateItem(index, {
                        grossWeight: e.target.value
                          ? parseFloat(e.target.value)
                          : undefined,
                      })
                    }
                  />
                  <Input
                    label="Net weight (g)"
                    type="number"
                    step="0.01"
                    value={item.netWeight ?? ""}
                    onChange={(e) =>
                      updateItem(index, {
                        netWeight: e.target.value
                          ? parseFloat(e.target.value)
                          : undefined,
                      })
                    }
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm font-medium text-charcoal-600">
                      Metal configuration
                    </p>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => addMetal(index)}
                    >
                      <Plus size={14} />
                      Add metal
                    </Button>
                  </div>
                  <div className="space-y-2">
                    {item.metals.map((m, mi) => (
                      <div
                        key={mi}
                        className="grid gap-2 sm:grid-cols-[1fr_1fr_100px_auto] items-end"
                      >
                        <Input
                          label={mi === 0 ? "Metal" : undefined}
                          value={m.metalName}
                          onChange={(e) =>
                            updateMetal(index, mi, { metalName: e.target.value })
                          }
                        />
                        <Input
                          label={mi === 0 ? "Purity / Variant" : undefined}
                          value={m.variantName}
                          onChange={(e) =>
                            updateMetal(index, mi, { variantName: e.target.value })
                          }
                        />
                        <Input
                          label={mi === 0 ? "Weight (g)" : undefined}
                          type="number"
                          step="0.01"
                          value={m.weightInGrams}
                          onChange={(e) =>
                            updateMetal(index, mi, {
                              weightInGrams: parseFloat(e.target.value) || 0,
                            })
                          }
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => removeMetal(index, mi)}
                          className="text-red-400"
                        >
                          <Trash2 size={14} />
                        </Button>
                      </div>
                    ))}
                    {!item.metals.length && (
                      <p className="text-xs text-charcoal-400">No metals added</p>
                    )}
                  </div>
                </div>

                {item.gemstones.length > 0 && (
                  <div>
                    <p className="text-sm font-medium text-charcoal-600 mb-2">Gemstones</p>
                    <ul className="space-y-1 text-sm text-charcoal-600">
                      {item.gemstones.map((g, gi) => (
                        <li key={gi} className="rounded-lg bg-charcoal-50 px-3 py-2">
                          {g.gemstoneName}
                          {g.variantName ? ` · ${g.variantName}` : ""} · {g.weightInCarats}
                          ct × {g.quantity}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <Textarea
                  label="Item notes for designer"
                  rows={2}
                  value={item.itemNotes}
                  onChange={(e) => updateItem(index, { itemNotes: e.target.value })}
                  placeholder="Stone setting style, finish, engraving, etc."
                />
              </div>
            </Card>
          ))}
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Assignment</CardTitle>
            </CardHeader>
            <div className="px-4 pb-4 md:px-6 md:pb-6 space-y-4">
              <Select
                label="Assign designer"
                placeholder="Select designer (optional)"
                options={[
                  { value: "", label: "Unassigned" },
                  ...designers.map((d) => ({
                    value: d._id,
                    label: d.specialty ? `${d.name} — ${d.specialty}` : d.name,
                  })),
                ]}
                value={designerId}
                onChange={(e) => setDesignerId(e.target.value)}
              />
              <Input
                label="Due date"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
              <Textarea
                label="Designer notes"
                rows={4}
                value={designerNotes}
                onChange={(e) => setDesignerNotes(e.target.value)}
                placeholder="Internal notes for the designer…"
              />
              <Textarea
                label="Special instructions"
                rows={3}
                value={specialInstructions}
                onChange={(e) => setSpecialInstructions(e.target.value)}
                placeholder="Finish, hallmark, packaging notes…"
              />
              <Button
                type="button"
                variant="primary"
                className="w-full"
                disabled={isSubmitting || !selectedOrder}
                onClick={onSubmit}
              >
                {isSubmitting ? "Creating…" : "Create Work Sheet"}
              </Button>
              <Link href="/admin/designer-works" className="block">
                <Button type="button" variant="outline" className="w-full">
                  Cancel
                </Button>
              </Link>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

export default function NewDesignerWorkPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-64 w-full" />
        </div>
      }
    >
      <NewDesignerWorkInner />
    </Suspense>
  );
}

"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Plus, BadgeIndianRupee } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { Select } from "@/components/ui/Select";
import { Card, CardHeader, CardTitle } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Skeleton } from "@/components/ui/Skeleton";
import { PriceDisplay } from "@/components/ui/PriceDisplay";
import { Breadcrumb } from "@/components/shared/Breadcrumb";
import { formatCurrency, formatDate } from "@/lib/utils";
import {
  COMMISSION_PAYMENT_MODES,
  DESIGNER_WORK_STATUS_BADGE,
  DESIGNER_WORK_STATUS_LABELS,
  type DesignerWorkStatusValue,
} from "@/constants/designerWork";

interface DesignerDetail {
  _id: string;
  name: string;
  phone?: string;
  email?: string;
  specialty?: string;
  notes?: string;
  isActive: boolean;
  totalCommissionPaid: number;
  workCount: number;
  activeWorkCount: number;
  commissions: Array<{
    _id: string;
    amount: number;
    date: string;
    note?: string;
    paymentMode?: string;
    workNumber?: string;
  }>;
  works: Array<{
    _id: string;
    workNumber: string;
    orderNumber: string;
    status: string;
    createdAt: string;
    dueDate?: string;
  }>;
}

export default function DesignerDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const [designer, setDesigner] = useState<DesignerDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [showCommission, setShowCommission] = useState(false);
  const [commissionAmount, setCommissionAmount] = useState("");
  const [commissionNote, setCommissionNote] = useState("");
  const [commissionMode, setCommissionMode] = useState("cash");
  const [commissionWork, setCommissionWork] = useState("");
  const [isPaying, setIsPaying] = useState(false);

  const [form, setForm] = useState({
    name: "",
    phone: "",
    email: "",
    specialty: "",
    notes: "",
    isActive: true,
  });

  const fetchDesigner = useCallback(async () => {
    try {
      setIsLoading(true);
      const res = await fetch(`/api/designers/${id}`);
      const data = await res.json();
      if (data.success) {
        setDesigner(data.data);
        setForm({
          name: data.data.name || "",
          phone: data.data.phone || "",
          email: data.data.email || "",
          specialty: data.data.specialty || "",
          notes: data.data.notes || "",
          isActive: data.data.isActive !== false,
        });
      } else {
        toast.error("Designer not found");
        router.push("/admin/designers");
      }
    } catch {
      toast.error("Failed to load designer");
    } finally {
      setIsLoading(false);
    }
  }, [id, router]);

  useEffect(() => {
    fetchDesigner();
  }, [fetchDesigner]);

  const saveProfile = async () => {
    setIsSaving(true);
    try {
      const res = await fetch(`/api/designers/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (data.success) {
        toast.success("Designer updated");
        fetchDesigner();
      } else {
        toast.error(data.error || "Update failed");
      }
    } catch {
      toast.error("Update failed");
    } finally {
      setIsSaving(false);
    }
  };

  const recordCommission = async () => {
    const amount = parseFloat(commissionAmount);
    if (!amount || amount <= 0) {
      toast.error("Enter a valid commission amount");
      return;
    }
    setIsPaying(true);
    try {
      const res = await fetch(`/api/designers/${id}/commissions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount,
          note: commissionNote,
          paymentMode: commissionMode,
          workNumber: commissionWork,
        }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success(data.message || "Commission recorded");
        setShowCommission(false);
        setCommissionAmount("");
        setCommissionNote("");
        setCommissionWork("");
        fetchDesigner();
      } else {
        toast.error(data.error || "Failed to record commission");
      }
    } catch {
      toast.error("Failed to record commission");
    } finally {
      setIsPaying(false);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!designer) return null;

  return (
    <div className="space-y-6">
      <Breadcrumb
        items={[
          { label: "Dashboard", href: "/admin/dashboard" },
          { label: "Designers", href: "/admin/designers" },
          { label: designer.name },
        ]}
      />

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/designers"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-charcoal-200 text-charcoal-500 hover:bg-charcoal-50"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-heading font-bold text-charcoal-700">
                {designer.name}
              </h1>
              <Badge variant={designer.isActive ? "success" : "error"} size="sm">
                {designer.isActive ? "Active" : "Inactive"}
              </Badge>
            </div>
            <p className="text-sm text-charcoal-400">
              {designer.activeWorkCount} active · {designer.workCount} total works
            </p>
          </div>
        </div>
        <Button variant="primary" onClick={() => setShowCommission(true)}>
          <BadgeIndianRupee size={16} />
          Add Commission
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Profile</CardTitle>
            </CardHeader>
            <div className="px-4 pb-4 md:px-6 md:pb-6 space-y-4">
              <Input
                label="Name"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Phone"
                  value={form.phone}
                  onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                />
                <Input
                  label="Email"
                  value={form.email}
                  onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                />
              </div>
              <Input
                label="Specialty"
                value={form.specialty}
                onChange={(e) =>
                  setForm((f) => ({ ...f, specialty: e.target.value }))
                }
              />
              <Textarea
                label="Notes"
                rows={3}
                value={form.notes}
                onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
              />
              <label className="flex items-center gap-2 text-sm text-charcoal-600">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, isActive: e.target.checked }))
                  }
                  className="accent-gold-500"
                />
                Active designer
              </label>
              <Button variant="primary" onClick={saveProfile} disabled={isSaving}>
                {isSaving ? "Saving…" : "Save Changes"}
              </Button>
            </div>
          </Card>

          <Card className="p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-charcoal-700">Assigned works</h2>
              <Link href="/admin/designer-works" className="text-xs text-gold-600">
                View all
              </Link>
            </div>
            {!designer.works?.length ? (
              <p className="text-sm text-charcoal-400 text-center py-6">
                No work sheets assigned yet
              </p>
            ) : (
              <ul className="space-y-2">
                {designer.works.map((w) => (
                  <li key={w._id}>
                    <Link
                      href={`/admin/designer-works/${w._id}`}
                      className="flex items-center justify-between rounded-xl border border-charcoal-100 px-3 py-2.5 hover:bg-gold-50/40"
                    >
                      <div>
                        <p className="text-sm font-mono font-medium text-charcoal-700">
                          {w.workNumber}
                        </p>
                        <p className="text-xs text-charcoal-400">
                          {w.orderNumber} · {formatDate(w.createdAt)}
                        </p>
                      </div>
                      <Badge
                        variant={
                          DESIGNER_WORK_STATUS_BADGE[
                            w.status as DesignerWorkStatusValue
                          ] || "gold"
                        }
                        size="sm"
                      >
                        {DESIGNER_WORK_STATUS_LABELS[
                          w.status as DesignerWorkStatusValue
                        ] || w.status}
                      </Badge>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="p-5">
            <p className="text-xs text-charcoal-400">Total commissions paid</p>
            <PriceDisplay amount={designer.totalCommissionPaid} size="lg" />
          </Card>

          <Card className="p-5">
            <h2 className="font-semibold text-charcoal-700 mb-3">Commission history</h2>
            {!designer.commissions?.length ? (
              <p className="text-sm text-charcoal-400 text-center py-4">
                No commissions yet
              </p>
            ) : (
              <ul className="space-y-2 max-h-96 overflow-y-auto">
                {[...designer.commissions].reverse().map((c) => (
                  <li
                    key={c._id}
                    className="rounded-lg border border-charcoal-100 px-3 py-2"
                  >
                    <div className="flex justify-between">
                      <span className="text-sm font-mono text-gold-700">
                        {formatCurrency(c.amount)}
                      </span>
                      <span className="text-xs text-charcoal-400">
                        {formatDate(c.date)}
                      </span>
                    </div>
                    <p className="text-xs text-charcoal-500 mt-0.5">
                      {c.paymentMode || "cash"}
                      {c.workNumber ? ` · ${c.workNumber}` : ""}
                      {c.note ? ` — ${c.note}` : ""}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>

      {showCommission && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <Card className="w-full max-w-md p-5 space-y-4">
            <h3 className="text-lg font-heading font-bold text-charcoal-700">
              Record commission
            </h3>
            <Input
              label="Amount (₹) *"
              type="number"
              min="0"
              step="0.01"
              value={commissionAmount}
              onChange={(e) => setCommissionAmount(e.target.value)}
            />
            <Select
              label="Payment mode"
              options={[...COMMISSION_PAYMENT_MODES]}
              value={commissionMode}
              onChange={(e) => setCommissionMode(e.target.value)}
            />
            <Input
              label="Work number (optional)"
              placeholder="DW-2026-0001"
              value={commissionWork}
              onChange={(e) => setCommissionWork(e.target.value)}
            />
            <Textarea
              label="Note"
              rows={2}
              value={commissionNote}
              onChange={(e) => setCommissionNote(e.target.value)}
            />
            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={() => setShowCommission(false)}>
                Cancel
              </Button>
              <Button variant="primary" onClick={recordCommission} disabled={isPaying}>
                {isPaying ? (
                  "Saving…"
                ) : (
                  <>
                    <Plus size={14} />
                    Save
                  </>
                )}
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}

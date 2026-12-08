"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, FileText, Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { Select } from "@/components/ui/Select";
import { Card, CardHeader, CardTitle } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Skeleton } from "@/components/ui/Skeleton";
import { Breadcrumb } from "@/components/shared/Breadcrumb";
import { formatDate } from "@/lib/utils";
import {
  DESIGNER_WORK_STATUSES,
  DESIGNER_WORK_STATUS_BADGE,
  DESIGNER_WORK_STATUS_LABELS,
  type DesignerWorkStatusValue,
} from "@/constants/designerWork";

interface WorkDetail {
  _id: string;
  workNumber: string;
  order: string;
  orderNumber: string;
  orderSource?: string;
  designer?: { _id: string; name: string } | string;
  designerName?: string;
  status: DesignerWorkStatusValue;
  designerNotes?: string;
  specialInstructions?: string;
  dueDate?: string;
  createdAt: string;
  items: Array<{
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
  }>;
}

interface DesignerOption {
  _id: string;
  name: string;
  specialty?: string;
}

export default function DesignerWorkDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const [work, setWork] = useState<WorkDetail | null>(null);
  const [designers, setDesigners] = useState<DesignerOption[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const [status, setStatus] = useState<string>("draft");
  const [designerId, setDesignerId] = useState("");
  const [designerNotes, setDesignerNotes] = useState("");
  const [specialInstructions, setSpecialInstructions] = useState("");
  const [dueDate, setDueDate] = useState("");

  const fetchWork = useCallback(async () => {
    try {
      setIsLoading(true);
      const [workRes, designersRes] = await Promise.all([
        fetch(`/api/designer-works/${id}`),
        fetch("/api/designers?active=true&limit=100"),
      ]);
      const workData = await workRes.json();
      const designersData = await designersRes.json();
      if (designersData.success) setDesigners(designersData.data);
      if (workData.success) {
        const w = workData.data as WorkDetail;
        setWork(w);
        setStatus(w.status);
        setDesignerNotes(w.designerNotes || "");
        setSpecialInstructions(w.specialInstructions || "");
        setDueDate(w.dueDate ? w.dueDate.slice(0, 10) : "");
        const dId =
          typeof w.designer === "object" && w.designer
            ? w.designer._id
            : typeof w.designer === "string"
              ? w.designer
              : "";
        setDesignerId(dId);
      } else {
        toast.error("Work sheet not found");
        router.push("/admin/designer-works");
      }
    } catch {
      toast.error("Failed to load work sheet");
    } finally {
      setIsLoading(false);
    }
  }, [id, router]);

  useEffect(() => {
    fetchWork();
  }, [fetchWork]);

  const save = async () => {
    setIsSaving(true);
    try {
      const res = await fetch(`/api/designer-works/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          designerId: designerId || null,
          designerNotes,
          specialInstructions,
          dueDate: dueDate || null,
        }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success("Work sheet updated");
        fetchWork();
      } else {
        toast.error(data.error || "Update failed");
      }
    } catch {
      toast.error("Update failed");
    } finally {
      setIsSaving(false);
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

  if (!work) return null;

  return (
    <div className="space-y-6">
      <Breadcrumb
        items={[
          { label: "Dashboard", href: "/admin/dashboard" },
          { label: "Designers", href: "/admin/designers" },
          { label: "Work Sheets", href: "/admin/designer-works" },
          { label: work.workNumber },
        ]}
      />

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/designer-works"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-charcoal-200 text-charcoal-500 hover:bg-charcoal-50"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-mono text-xl font-bold text-charcoal-700">
                {work.workNumber}
              </h1>
              <Badge
                variant={
                  DESIGNER_WORK_STATUS_BADGE[work.status] || "gold"
                }
              >
                {DESIGNER_WORK_STATUS_LABELS[work.status]}
              </Badge>
            </div>
            <p className="text-sm text-charcoal-400">
              Order{" "}
              <Link
                href={`/admin/orders/${work.order}`}
                className="text-gold-600 hover:underline"
              >
                {work.orderNumber}
              </Link>
              {work.orderSource === "offline" ? " · Offline" : " · Online"} ·{" "}
              {formatDate(work.createdAt)}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <a
            href={`/api/designer-works/${work._id}/pdf`}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Button variant="primary">
              <FileText size={16} />
              Print for Designer
            </Button>
          </a>
          <Button variant="outline" onClick={save} disabled={isSaving}>
            <Save size={16} />
            {isSaving ? "Saving…" : "Save"}
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-4">
          {work.items.map((item, i) => (
            <Card key={i} className="p-5">
              <h2 className="font-semibold text-charcoal-700">
                {i + 1}. {item.productName}
              </h2>
              <p className="text-xs font-mono text-charcoal-400 mt-0.5">
                {item.productCode} · Qty {item.quantity}
                {item.category ? ` · ${item.category}` : ""}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {item.selectedSize && (
                  <Badge variant="gold" size="sm">
                    Size: {item.selectedSize}
                  </Badge>
                )}
                {item.selectedColor && (
                  <Badge variant="gold" size="sm">
                    Colour: {item.selectedColor}
                  </Badge>
                )}
                {item.grossWeight != null && (
                  <Badge variant="info" size="sm">
                    Gross: {item.grossWeight}g
                  </Badge>
                )}
                {item.netWeight != null && (
                  <Badge variant="info" size="sm">
                    Net: {item.netWeight}g
                  </Badge>
                )}
              </div>

              <div className="mt-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-charcoal-400 mb-2">
                  Metal configuration
                </p>
                {item.metals.length === 0 ? (
                  <p className="text-sm text-charcoal-400">None recorded</p>
                ) : (
                  <ul className="space-y-1">
                    {item.metals.map((m, mi) => (
                      <li
                        key={mi}
                        className="rounded-lg border border-gold-100 bg-gold-50/40 px-3 py-2 text-sm text-charcoal-700"
                      >
                        {m.metalName} · {m.variantName} ·{" "}
                        <span className="font-mono">{m.weightInGrams} g</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {item.gemstones.length > 0 && (
                <div className="mt-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-charcoal-400 mb-2">
                    Gemstones
                  </p>
                  <ul className="space-y-1">
                    {item.gemstones.map((g, gi) => (
                      <li
                        key={gi}
                        className="rounded-lg border border-rose-100 bg-rose-50/40 px-3 py-2 text-sm text-charcoal-700"
                      >
                        {g.gemstoneName}
                        {g.variantName ? ` · ${g.variantName}` : ""} ·{" "}
                        {g.weightInCarats} ct × {g.quantity}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {item.itemNotes && (
                <p className="mt-3 text-sm text-charcoal-600 border-t border-charcoal-100 pt-3">
                  <span className="font-medium">Item notes:</span> {item.itemNotes}
                </p>
              )}
            </Card>
          ))}

          <Card className="p-4 border-dashed border-charcoal-200 bg-charcoal-50/30">
            <p className="text-xs text-charcoal-500">
              This sheet is production-safe: customer identity and pricing are not shown on the
              printable PDF.
            </p>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Manage</CardTitle>
            </CardHeader>
            <div className="px-4 pb-4 md:px-6 md:pb-6 space-y-4">
              <Select
                label="Status"
                options={DESIGNER_WORK_STATUSES.map((s) => ({
                  value: s,
                  label: DESIGNER_WORK_STATUS_LABELS[s],
                }))}
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              />
              <Select
                label="Designer"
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
              />
              <Textarea
                label="Special instructions"
                rows={3}
                value={specialInstructions}
                onChange={(e) => setSpecialInstructions(e.target.value)}
              />
              <Button
                variant="primary"
                className="w-full"
                onClick={save}
                disabled={isSaving}
              >
                <Save size={16} />
                {isSaving ? "Saving…" : "Save changes"}
              </Button>
              <a
                href={`/api/designer-works/${work._id}/pdf`}
                target="_blank"
                rel="noopener noreferrer"
                className="block"
              >
                <Button variant="outline" className="w-full">
                  <FileText size={16} />
                  Print / Download PDF
                </Button>
              </a>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

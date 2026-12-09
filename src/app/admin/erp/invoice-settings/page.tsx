"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Card, CardHeader, CardTitle } from "@/components/ui/Card";
import { Breadcrumb } from "@/components/shared/Breadcrumb";
import { Skeleton } from "@/components/ui/Skeleton";

export default function InvoiceSettingsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    companyName: "",
    tagline: "",
    address: "",
    phone: "",
    email: "",
    gstin: "",
    logoUrl: "",
    signatureUrl: "",
    qrCodeUrl: "",
    invoiceTemplate: "classic",
    paperSize: "A4",
    defaultGstEnabled: true,
    defaultGstPercentage: 3,
  });

  useEffect(() => {
    fetch("/api/erp/settings")
      .then((r) => r.json())
      .then((d) => {
        if (d.success) {
          setForm((f) => ({
            ...f,
            companyName: d.data.companyName || "",
            tagline: d.data.tagline || "",
            address: d.data.address || "",
            phone: d.data.phone || "",
            email: d.data.email || "",
            gstin: d.data.gstin || "",
            logoUrl: d.data.logoUrl || "",
            signatureUrl: d.data.signatureUrl || "",
            qrCodeUrl: d.data.qrCodeUrl || "",
            invoiceTemplate: d.data.invoiceTemplate || "classic",
            paperSize: d.data.paperSize || "A4",
            defaultGstEnabled: d.data.defaultGstEnabled !== false,
            defaultGstPercentage: d.data.defaultGstPercentage ?? 3,
          }));
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const save = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/erp/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (data.success) toast.success("Invoice settings saved");
      else toast.error(data.error || "Save failed");
    } catch {
      toast.error("Save failed");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <Breadcrumb
        items={[
          { label: "Dashboard", href: "/admin/dashboard" },
          { label: "ERP", href: "/admin/erp" },
          { label: "Invoice Settings" },
        ]}
      />
      <div>
        <h1 className="text-2xl font-heading font-bold text-charcoal-700">
          Invoice Settings
        </h1>
        <p className="text-sm text-charcoal-400 mt-1">
          Logo, signature, QR, template & paper size for printable invoices
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Company & branding</CardTitle>
        </CardHeader>
        <div className="px-4 pb-4 md:px-6 md:pb-6 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Company name"
              value={form.companyName}
              onChange={(e) => setForm((f) => ({ ...f, companyName: e.target.value }))}
            />
            <Input
              label="Tagline"
              value={form.tagline}
              onChange={(e) => setForm((f) => ({ ...f, tagline: e.target.value }))}
            />
          </div>
          <Input
            label="Address"
            value={form.address}
            onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
          />
          <div className="grid gap-4 sm:grid-cols-3">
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
            <Input
              label="GSTIN"
              value={form.gstin}
              onChange={(e) => setForm((f) => ({ ...f, gstin: e.target.value }))}
            />
          </div>
          <Input
            label="Logo URL"
            value={form.logoUrl}
            onChange={(e) => setForm((f) => ({ ...f, logoUrl: e.target.value }))}
            placeholder="https://…/logo.png"
          />
          <Input
            label="Signature URL"
            value={form.signatureUrl}
            onChange={(e) => setForm((f) => ({ ...f, signatureUrl: e.target.value }))}
            placeholder="https://…/signature.png"
          />
          <Input
            label="Payment QR code URL"
            value={form.qrCodeUrl}
            onChange={(e) => setForm((f) => ({ ...f, qrCodeUrl: e.target.value }))}
            placeholder="https://…/upi-qr.png"
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Select
              label="Invoice template"
              options={[
                { value: "classic", label: "Classic" },
                { value: "modern", label: "Modern" },
                { value: "compact", label: "Compact" },
              ]}
              value={form.invoiceTemplate}
              onChange={(e) =>
                setForm((f) => ({ ...f, invoiceTemplate: e.target.value }))
              }
            />
            <Select
              label="Paper size"
              options={[
                { value: "A4", label: "A4" },
                { value: "A5", label: "A5" },
                { value: "Letter", label: "Letter" },
                { value: "Thermal-80", label: "Thermal 80mm" },
              ]}
              value={form.paperSize}
              onChange={(e) => setForm((f) => ({ ...f, paperSize: e.target.value }))}
            />
          </div>
          <label className="flex items-center gap-2 text-sm text-charcoal-600">
            <input
              type="checkbox"
              checked={form.defaultGstEnabled}
              onChange={(e) =>
                setForm((f) => ({ ...f, defaultGstEnabled: e.target.checked }))
              }
              className="accent-gold-500"
            />
            Default GST billing enabled
          </label>
          <Input
            label="Default GST %"
            type="number"
            min={0}
            max={40}
            value={form.defaultGstPercentage}
            onChange={(e) =>
              setForm((f) => ({
                ...f,
                defaultGstPercentage: parseFloat(e.target.value) || 0,
              }))
            }
          />
          <Button variant="primary" onClick={save} disabled={saving}>
            {saving ? "Saving…" : "Save Invoice Settings"}
          </Button>
        </div>
      </Card>
    </div>
  );
}

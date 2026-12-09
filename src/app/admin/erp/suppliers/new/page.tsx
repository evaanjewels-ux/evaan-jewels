"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { Card, CardHeader, CardTitle } from "@/components/ui/Card";
import { Breadcrumb } from "@/components/shared/Breadcrumb";

export default function NewSupplierPage() {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [form, setForm] = useState({
    name: "",
    phone: "",
    email: "",
    address: "",
    gstin: "",
    contactPerson: "",
    notes: "",
  });

  const verifyGstin = async () => {
    if (!form.gstin) return;
    setVerifying(true);
    try {
      const res = await fetch("/api/erp/gstin/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ gstin: form.gstin }),
      });
      const data = await res.json();
      if (data.success) {
        setForm((f) => ({ ...f, gstin: data.data.normalized }));
        toast.success(data.data.message);
      } else {
        toast.error(data.error || "Invalid GSTIN");
      }
    } catch {
      toast.error("Verification failed");
    } finally {
      setVerifying(false);
    }
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/suppliers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (data.success) {
        toast.success("Supplier created");
        router.push("/admin/erp/suppliers");
      } else {
        toast.error(data.error || "Failed");
      }
    } catch {
      toast.error("Failed to create supplier");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <Breadcrumb
        items={[
          { label: "Dashboard", href: "/admin/dashboard" },
          { label: "ERP", href: "/admin/erp" },
          { label: "Suppliers", href: "/admin/erp/suppliers" },
          { label: "Add" },
        ]}
      />
      <h1 className="text-2xl font-heading font-bold text-charcoal-700">Add Supplier</h1>
      <form onSubmit={onSubmit}>
        <Card>
          <CardHeader>
            <CardTitle>Supplier details</CardTitle>
          </CardHeader>
          <div className="px-4 pb-4 md:px-6 md:pb-6 space-y-4">
            <Input
              label="Name *"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              required
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Phone"
                value={form.phone}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
              />
              <Input
                label="Email"
                type="email"
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              />
            </div>
            <Input
              label="Contact person"
              value={form.contactPerson}
              onChange={(e) => setForm((f) => ({ ...f, contactPerson: e.target.value }))}
            />
            <div className="flex gap-2 items-end">
              <div className="flex-1">
                <Input
                  label="GSTIN"
                  value={form.gstin}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, gstin: e.target.value.toUpperCase() }))
                  }
                  placeholder="22AAAAA0000A1Z5"
                />
              </div>
              <Button type="button" variant="outline" onClick={verifyGstin} disabled={verifying}>
                {verifying ? "Checking…" : "Verify"}
              </Button>
            </div>
            <Input
              label="Address"
              value={form.address}
              onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
            />
            <Textarea
              label="Notes"
              rows={3}
              value={form.notes}
              onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
            />
            <div className="flex gap-2">
              <Button type="submit" variant="primary" disabled={isSubmitting}>
                {isSubmitting ? "Saving…" : "Save Supplier"}
              </Button>
              <Button type="button" variant="outline" onClick={() => router.back()}>
                Cancel
              </Button>
            </div>
          </div>
        </Card>
      </form>
    </div>
  );
}

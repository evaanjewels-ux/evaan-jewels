"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { Select } from "@/components/ui/Select";
import { Card, CardHeader, CardTitle } from "@/components/ui/Card";
import { Breadcrumb } from "@/components/shared/Breadcrumb";
import { Skeleton } from "@/components/ui/Skeleton";

export default function SmsSettingsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    smsOnSale: false,
    smsProvider: "none",
    smsApiKey: "",
    smsSenderId: "",
    smsTemplate: "",
  });

  useEffect(() => {
    fetch("/api/erp/settings")
      .then((r) => r.json())
      .then((d) => {
        if (d.success) {
          setForm({
            smsOnSale: !!d.data.smsOnSale,
            smsProvider: d.data.smsProvider || "none",
            smsApiKey: "",
            smsSenderId: d.data.smsSenderId || "",
            smsTemplate: d.data.smsTemplate || "",
          });
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const save = async () => {
    setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        smsOnSale: form.smsOnSale,
        smsProvider: form.smsProvider,
        smsSenderId: form.smsSenderId,
        smsTemplate: form.smsTemplate,
      };
      if (form.smsApiKey.trim()) payload.smsApiKey = form.smsApiKey.trim();
      const res = await fetch("/api/erp/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (data.success) toast.success("SMS settings saved");
      else toast.error(data.error || "Save failed");
    } catch {
      toast.error("Save failed");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Skeleton className="h-64 w-full" />;

  return (
    <div className="space-y-6 max-w-2xl">
      <Breadcrumb
        items={[
          { label: "Dashboard", href: "/admin/dashboard" },
          { label: "ERP", href: "/admin/erp" },
          { label: "SMS on Sale" },
        ]}
      />
      <div>
        <h1 className="text-2xl font-heading font-bold text-charcoal-700">SMS on Sale</h1>
        <p className="text-sm text-charcoal-400 mt-1">
          Send SMS to customers when a bill is created
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>SMS configuration</CardTitle>
        </CardHeader>
        <div className="px-4 pb-4 md:px-6 md:pb-6 space-y-4">
          <label className="flex items-center gap-2 text-sm text-charcoal-700">
            <input
              type="checkbox"
              checked={form.smsOnSale}
              onChange={(e) => setForm((f) => ({ ...f, smsOnSale: e.target.checked }))}
              className="accent-gold-500"
            />
            Enable SMS alerts on sale
          </label>
          <Select
            label="Provider"
            options={[
              { value: "none", label: "None" },
              { value: "msg91", label: "MSG91" },
              { value: "twilio", label: "Twilio" },
              { value: "custom", label: "Custom webhook" },
            ]}
            value={form.smsProvider}
            onChange={(e) => setForm((f) => ({ ...f, smsProvider: e.target.value }))}
          />
          <Input
            label="API key / webhook URL"
            type="password"
            value={form.smsApiKey}
            onChange={(e) => setForm((f) => ({ ...f, smsApiKey: e.target.value }))}
            placeholder="Leave blank to keep existing key"
          />
          <Input
            label="Sender ID / From number"
            value={form.smsSenderId}
            onChange={(e) => setForm((f) => ({ ...f, smsSenderId: e.target.value }))}
          />
          <Textarea
            label="Template"
            rows={4}
            value={form.smsTemplate}
            onChange={(e) => setForm((f) => ({ ...f, smsTemplate: e.target.value }))}
            helperText="Tokens: {{billNumber}} {{amount}} {{customerName}}"
          />
          <Button variant="primary" onClick={save} disabled={saving}>
            {saving ? "Saving…" : "Save SMS Settings"}
          </Button>
        </div>
      </Card>
    </div>
  );
}

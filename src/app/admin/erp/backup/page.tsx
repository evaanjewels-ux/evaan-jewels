"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Download, HardDrive } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Card, CardHeader, CardTitle } from "@/components/ui/Card";
import { Breadcrumb } from "@/components/shared/Breadcrumb";
import { formatDateTime } from "@/lib/utils";

export default function BackupPage() {
  const [downloading, setDownloading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [lastBackupAt, setLastBackupAt] = useState<string | null>(null);
  const [googleDriveBackupEnabled, setGoogleDriveBackupEnabled] = useState(false);
  const [googleDriveFolderId, setGoogleDriveFolderId] = useState("");

  useEffect(() => {
    fetch("/api/erp/settings")
      .then((r) => r.json())
      .then((d) => {
        if (d.success) {
          setLastBackupAt(d.data.lastBackupAt || null);
          setGoogleDriveBackupEnabled(!!d.data.googleDriveBackupEnabled);
          setGoogleDriveFolderId(d.data.googleDriveFolderId || "");
        }
      });
  }, []);

  const downloadBackup = async () => {
    setDownloading(true);
    try {
      const res = await fetch("/api/erp/backup");
      if (!res.ok) throw new Error("Backup failed");
      const blob = await res.blob();
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download =
        res.headers.get("Content-Disposition")?.match(/filename="(.+)"/)?.[1] ||
        "evaan-erp-backup.json";
      a.click();
      URL.revokeObjectURL(a.href);
      setLastBackupAt(new Date().toISOString());
      toast.success("Backup downloaded");
    } catch {
      toast.error("Backup failed");
    } finally {
      setDownloading(false);
    }
  };

  const saveDriveSettings = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/erp/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          googleDriveBackupEnabled,
          googleDriveFolderId,
        }),
      });
      const data = await res.json();
      if (data.success) toast.success("Backup settings saved");
      else toast.error(data.error || "Save failed");
    } catch {
      toast.error("Save failed");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <Breadcrumb
        items={[
          { label: "Dashboard", href: "/admin/dashboard" },
          { label: "ERP", href: "/admin/erp" },
          { label: "Backup" },
        ]}
      />
      <div>
        <h1 className="text-2xl font-heading font-bold text-charcoal-700">
          Backup Center
        </h1>
        <p className="text-sm text-charcoal-400 mt-1">
          Download full ERP backups and configure Google Drive backup options
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <HardDrive size={18} className="text-gold-600" />
            Local / downloadable backup
          </CardTitle>
        </CardHeader>
        <div className="px-4 pb-4 md:px-6 md:pb-6 space-y-3">
          <p className="text-sm text-charcoal-500">
            Exports products, customers, suppliers, bills, orders, designers and ERP
            settings as JSON.
          </p>
          {lastBackupAt && (
            <p className="text-xs text-charcoal-400">
              Last backup: {formatDateTime(lastBackupAt)}
            </p>
          )}
          <Button variant="primary" onClick={downloadBackup} disabled={downloading}>
            <Download size={16} />
            {downloading ? "Preparing…" : "Download Backup"}
          </Button>
        </div>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Google Drive backup</CardTitle>
        </CardHeader>
        <div className="px-4 pb-4 md:px-6 md:pb-6 space-y-4">
          <label className="flex items-center gap-2 text-sm text-charcoal-700">
            <input
              type="checkbox"
              checked={googleDriveBackupEnabled}
              onChange={(e) => setGoogleDriveBackupEnabled(e.target.checked)}
              className="accent-gold-500"
            />
            Enable Google Drive backup preference
          </label>
          <Input
            label="Google Drive folder ID"
            value={googleDriveFolderId}
            onChange={(e) => setGoogleDriveFolderId(e.target.value)}
            placeholder="Optional folder id for scheduled uploads"
          />
          <p className="text-xs text-charcoal-400">
            Preference is stored now. Connect a Google service account in environment
            variables to automate uploads from a scheduled job.
          </p>
          <Button variant="outline" onClick={saveDriveSettings} disabled={saving}>
            {saving ? "Saving…" : "Save Drive Settings"}
          </Button>
        </div>
      </Card>
    </div>
  );
}

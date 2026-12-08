"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Plus,
  Users,
  ClipboardList,
  BadgeIndianRupee,
  Briefcase,
  ArrowRight,
  Search,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Skeleton } from "@/components/ui/Skeleton";
import { EmptyState } from "@/components/ui/EmptyState";
import { SearchBar } from "@/components/ui/SearchBar";
import { PriceDisplay } from "@/components/ui/PriceDisplay";
import { Breadcrumb } from "@/components/shared/Breadcrumb";
import { formatCurrency, formatDate } from "@/lib/utils";
import { staggerContainer, staggerItem } from "@/lib/animations";
import {
  DESIGNER_WORK_STATUS_LABELS,
  type DesignerWorkStatusValue,
} from "@/constants/designerWork";

interface DashboardData {
  totals: {
    designers: number;
    activeDesigners: number;
    totalWorks: number;
    activeWorks: number;
    completedWorks: number;
    totalCommissionPaid: number;
  };
  workByStatus: Record<string, number>;
  designerWorkload: Array<{
    _id: string;
    activeWorks: number;
    designerName: string;
  }>;
  recentCommissions: Array<{
    designerName: string;
    amount: number;
    date: string;
    note?: string;
    workNumber?: string;
  }>;
  recentWorks: Array<{
    _id: string;
    workNumber: string;
    orderNumber: string;
    designerName?: string;
    status: string;
    createdAt: string;
  }>;
}

interface DesignerRow {
  _id: string;
  name: string;
  phone?: string;
  specialty?: string;
  isActive: boolean;
  workCount: number;
  activeWorkCount: number;
  totalCommissionPaid: number;
}

export default function DesignersDashboardPage() {
  const [dash, setDash] = useState<DashboardData | null>(null);
  const [designers, setDesigners] = useState<DesignerRow[]>([]);
  const [search, setSearch] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  const load = useCallback(async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams({ limit: "50" });
      if (search) params.set("search", search);
      const [dashRes, listRes] = await Promise.all([
        fetch("/api/designers/dashboard", { cache: "no-store" }),
        fetch(`/api/designers?${params}`, { cache: "no-store" }),
      ]);
      const dashData = await dashRes.json();
      const listData = await listRes.json();
      if (dashData.success) setDash(dashData.data);
      if (listData.success) setDesigners(listData.data);
      if (!dashData.success || !listData.success) {
        toast.error("Failed to load designer dashboard");
      }
    } catch {
      toast.error("Failed to load designer dashboard");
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
          { label: "Designers" },
        ]}
      />

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-heading font-bold text-charcoal-700">
            Designer Works
          </h1>
          <p className="text-sm text-charcoal-400 mt-1">
            Assign production sheets, track workload, and record commissions
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/designer-works">
            <Button variant="outline">
              <ClipboardList size={16} />
              All Work Sheets
            </Button>
          </Link>
          <Link href="/admin/designers/new">
            <Button variant="primary">
              <Plus size={16} />
              Add Designer
            </Button>
          </Link>
        </div>
      </div>

      {/* Stats */}
      {isLoading && !dash ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-xl" />
          ))}
        </div>
      ) : dash ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-charcoal-400">Active Designers</p>
                <p className="text-2xl font-heading font-bold text-charcoal-700">
                  {dash.totals.activeDesigners}
                  <span className="text-sm font-normal text-charcoal-400">
                    /{dash.totals.designers}
                  </span>
                </p>
              </div>
              <div className="h-10 w-10 rounded-xl bg-gold-50 text-gold-600 flex items-center justify-center">
                <Users size={18} />
              </div>
            </div>
          </Card>
          <Card className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-charcoal-400">Active Work Sheets</p>
                <p className="text-2xl font-heading font-bold text-charcoal-700">
                  {dash.totals.activeWorks}
                </p>
              </div>
              <div className="h-10 w-10 rounded-xl bg-charcoal-50 text-charcoal-600 flex items-center justify-center">
                <Briefcase size={18} />
              </div>
            </div>
          </Card>
          <Card className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-charcoal-400">Completed</p>
                <p className="text-2xl font-heading font-bold text-charcoal-700">
                  {dash.totals.completedWorks}
                </p>
              </div>
              <div className="h-10 w-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <ClipboardList size={18} />
              </div>
            </div>
          </Card>
          <Card className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-charcoal-400">Commissions Paid</p>
                <PriceDisplay
                  amount={dash.totals.totalCommissionPaid}
                  size="lg"
                  className="font-heading"
                />
              </div>
              <div className="h-10 w-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
                <BadgeIndianRupee size={18} />
              </div>
            </div>
          </Card>
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Workload + status */}
        <div className="lg:col-span-2 space-y-6">
          <Card className="p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-charcoal-700">Workload by designer</h2>
              <Link
                href="/admin/designer-works"
                className="text-xs text-gold-600 hover:underline inline-flex items-center gap-1"
              >
                View all <ArrowRight size={12} />
              </Link>
            </div>
            {!dash?.designerWorkload?.length ? (
              <p className="text-sm text-charcoal-400 py-6 text-center">
                No active assigned works yet
              </p>
            ) : (
              <div className="space-y-2">
                {dash.designerWorkload.map((row) => (
                  <Link
                    key={String(row._id)}
                    href={`/admin/designers/${row._id}`}
                    className="flex items-center justify-between rounded-xl border border-charcoal-100 px-3 py-2.5 hover:bg-gold-50/40 transition-colors"
                  >
                    <span className="text-sm font-medium text-charcoal-700">
                      {row.designerName || "Designer"}
                    </span>
                    <Badge variant="info" size="sm">
                      {row.activeWorks} active
                    </Badge>
                  </Link>
                ))}
              </div>
            )}
          </Card>

          <Card className="p-5">
            <h2 className="font-semibold text-charcoal-700 mb-4">Status breakdown</h2>
            {dash ? (
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {Object.entries(dash.workByStatus).map(([status, count]) => (
                  <div
                    key={status}
                    className="rounded-xl border border-charcoal-100 bg-charcoal-50/40 p-3 text-center"
                  >
                    <p className="text-lg font-bold text-charcoal-700">{count}</p>
                    <p className="text-[11px] text-charcoal-400">
                      {DESIGNER_WORK_STATUS_LABELS[status as DesignerWorkStatusValue] ||
                        status}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <Skeleton className="h-20 w-full" />
            )}
          </Card>

          {/* Designers list */}
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
              <h2 className="font-semibold text-charcoal-700">Designers</h2>
              <div className="sm:w-72">
                <SearchBar
                  value={search}
                  onChange={setSearch}
                  placeholder="Search designers…"
                />
              </div>
            </div>

            {isLoading ? (
              <div className="space-y-2">
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="h-16 rounded-xl" />
                ))}
              </div>
            ) : designers.length === 0 ? (
              <EmptyState
                icon={search ? Search : Users}
                title={search ? "No designers match" : "No designers yet"}
                description={
                  search
                    ? "Try a different search"
                    : "Add your first designer to assign work sheets"
                }
                action={
                  !search ? (
                    <Link href="/admin/designers/new">
                      <Button variant="primary">
                        <Plus size={16} />
                        Add Designer
                      </Button>
                    </Link>
                  ) : undefined
                }
              />
            ) : (
              <motion.div
                variants={staggerContainer}
                initial="initial"
                animate="animate"
                className="space-y-2"
              >
                {designers.map((d) => (
                  <motion.div key={d._id} variants={staggerItem}>
                    <Link href={`/admin/designers/${d._id}`}>
                      <Card className="p-4 hover:border-gold-200 hover:shadow-card-hover transition-all">
                        <div className="flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <p className="font-medium text-charcoal-700 truncate">
                                {d.name}
                              </p>
                              <Badge
                                variant={d.isActive ? "success" : "error"}
                                size="sm"
                              >
                                {d.isActive ? "Active" : "Inactive"}
                              </Badge>
                            </div>
                            <p className="text-xs text-charcoal-400 mt-0.5">
                              {d.specialty || "General"}
                              {d.phone ? ` · ${d.phone}` : ""}
                            </p>
                          </div>
                          <div className="text-right shrink-0">
                            <p className="text-xs text-charcoal-500">
                              {d.activeWorkCount} active / {d.workCount} total
                            </p>
                            <p className="text-xs text-charcoal-400">
                              Paid {formatCurrency(d.totalCommissionPaid)}
                            </p>
                          </div>
                        </div>
                      </Card>
                    </Link>
                  </motion.div>
                ))}
              </motion.div>
            )}
          </div>
        </div>

        {/* Side: recent */}
        <div className="space-y-6">
          <Card className="p-5">
            <h2 className="font-semibold text-charcoal-700 mb-3">Recent work sheets</h2>
            {!dash?.recentWorks?.length ? (
              <p className="text-sm text-charcoal-400 text-center py-4">None yet</p>
            ) : (
              <ul className="space-y-2">
                {dash.recentWorks.map((w) => (
                  <li key={w._id}>
                    <Link
                      href={`/admin/designer-works/${w._id}`}
                      className="block rounded-lg border border-charcoal-100 px-3 py-2 hover:bg-charcoal-50"
                    >
                      <p className="text-sm font-mono font-medium text-charcoal-700">
                        {w.workNumber}
                      </p>
                      <p className="text-xs text-charcoal-400">
                        {w.orderNumber} · {w.designerName || "Unassigned"} ·{" "}
                        {DESIGNER_WORK_STATUS_LABELS[
                          w.status as DesignerWorkStatusValue
                        ] || w.status}
                      </p>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card className="p-5">
            <h2 className="font-semibold text-charcoal-700 mb-3">Recent commissions</h2>
            {!dash?.recentCommissions?.length ? (
              <p className="text-sm text-charcoal-400 text-center py-4">
                No commissions recorded
              </p>
            ) : (
              <ul className="space-y-2">
                {dash.recentCommissions.map((c, i) => (
                  <li
                    key={`${c.designerName}-${i}`}
                    className="rounded-lg border border-charcoal-100 px-3 py-2"
                  >
                    <div className="flex justify-between gap-2">
                      <p className="text-sm font-medium text-charcoal-700 truncate">
                        {c.designerName}
                      </p>
                      <span className="text-sm font-mono text-gold-700 shrink-0">
                        {formatCurrency(c.amount)}
                      </span>
                    </div>
                    <p className="text-xs text-charcoal-400">
                      {formatDate(c.date)}
                      {c.workNumber ? ` · ${c.workNumber}` : ""}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}

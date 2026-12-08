"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Plus, Search, ClipboardList, FileText } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Skeleton } from "@/components/ui/Skeleton";
import { EmptyState } from "@/components/ui/EmptyState";
import { SearchBar } from "@/components/ui/SearchBar";
import { Breadcrumb } from "@/components/shared/Breadcrumb";
import { formatDate } from "@/lib/utils";
import { staggerContainer, staggerItem } from "@/lib/animations";
import { ITEMS_PER_PAGE } from "@/constants";
import {
  DESIGNER_WORK_STATUSES,
  DESIGNER_WORK_STATUS_BADGE,
  DESIGNER_WORK_STATUS_LABELS,
  type DesignerWorkStatusValue,
} from "@/constants/designerWork";

interface WorkRow {
  _id: string;
  workNumber: string;
  orderNumber: string;
  orderSource?: string;
  designerName?: string;
  status: string;
  createdAt: string;
  items: { productName: string }[];
}

export default function DesignerWorksPage() {
  const [works, setWorks] = useState<WorkRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const fetchWorks = useCallback(async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(ITEMS_PER_PAGE),
      });
      if (search) params.set("search", search);
      if (status) params.set("status", status);
      const res = await fetch(`/api/designer-works?${params}`, { cache: "no-store" });
      const data = await res.json();
      if (data.success) {
        setWorks(data.data);
        setTotalPages(data.pagination.totalPages);
        setTotal(data.pagination.total);
      } else {
        toast.error(data.error || "Failed to load work sheets");
      }
    } catch {
      toast.error("Failed to load work sheets");
    } finally {
      setIsLoading(false);
    }
  }, [page, search, status]);

  useEffect(() => {
    fetchWorks();
  }, [fetchWorks]);

  useEffect(() => {
    setPage(1);
  }, [search, status]);

  return (
    <div className="space-y-6">
      <Breadcrumb
        items={[
          { label: "Dashboard", href: "/admin/dashboard" },
          { label: "Designers", href: "/admin/designers" },
          { label: "Work Sheets" },
        ]}
      />

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-heading font-bold text-charcoal-700">
            Designer Work Sheets
          </h1>
          <p className="text-sm text-charcoal-400 mt-1">
            {total} sheet{total !== 1 ? "s" : ""} · design & metal specs only (no customer/price)
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/admin/designers">
            <Button variant="outline">Designer Dashboard</Button>
          </Link>
          <Link href="/admin/designer-works/new">
            <Button variant="primary">
              <Plus size={16} />
              New Work Sheet
            </Button>
          </Link>
        </div>
      </div>

      <Card className="p-4">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="flex-1">
            <SearchBar
              value={search}
              onChange={setSearch}
              placeholder="Search by work no, order, designer, product…"
            />
          </div>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="h-10 rounded-xl border border-charcoal-200 px-3 text-sm text-charcoal-700 focus:outline-none focus:ring-2 focus:ring-gold-500"
          >
            <option value="">All statuses</option>
            {DESIGNER_WORK_STATUSES.map((s) => (
              <option key={s} value={s}>
                {DESIGNER_WORK_STATUS_LABELS[s]}
              </option>
            ))}
          </select>
        </div>
      </Card>

      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-20 rounded-xl" />
          ))}
        </div>
      ) : works.length === 0 ? (
        <EmptyState
          icon={search || status ? Search : ClipboardList}
          title="No work sheets found"
          description={
            search || status
              ? "Try adjusting filters"
              : "Create a work sheet from any online or offline order"
          }
          action={
            !search && !status ? (
              <Link href="/admin/designer-works/new">
                <Button variant="primary">
                  <Plus size={16} />
                  New Work Sheet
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
          {works.map((w) => (
            <motion.div key={w._id} variants={staggerItem}>
              <Card className="p-4 hover:border-gold-200 transition-colors">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <Link href={`/admin/designer-works/${w._id}`} className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-mono text-sm font-semibold text-charcoal-700">
                        {w.workNumber}
                      </p>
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
                      {w.orderSource === "offline" && (
                        <Badge variant="info" size="sm">
                          Offline order
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-charcoal-400 mt-1 truncate">
                      Order {w.orderNumber} · {w.designerName || "Unassigned"} ·{" "}
                      {w.items?.[0]?.productName || "—"}
                      {w.items?.length > 1 ? ` +${w.items.length - 1}` : ""}
                    </p>
                    <p className="text-xs text-charcoal-300 mt-0.5">
                      {formatDate(w.createdAt)}
                    </p>
                  </Link>
                  <div className="flex items-center gap-2 shrink-0">
                    <a
                      href={`/api/designer-works/${w._id}/pdf`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <Button variant="outline" size="sm">
                        <FileText size={14} />
                        Print
                      </Button>
                    </a>
                    <Link href={`/admin/designer-works/${w._id}`}>
                      <Button variant="ghost" size="sm">
                        Open
                      </Button>
                    </Link>
                  </div>
                </div>
              </Card>
            </motion.div>
          ))}
        </motion.div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            Previous
          </Button>
          <span className="text-sm text-charcoal-400">
            Page {page} of {totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );
}

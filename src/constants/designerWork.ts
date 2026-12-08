export const DESIGNER_WORK_STATUSES = [
  "draft",
  "assigned",
  "in_progress",
  "completed",
  "cancelled",
] as const;

export type DesignerWorkStatusValue = (typeof DESIGNER_WORK_STATUSES)[number];

export const DESIGNER_WORK_STATUS_LABELS: Record<DesignerWorkStatusValue, string> = {
  draft: "Draft",
  assigned: "Assigned",
  in_progress: "In Progress",
  completed: "Completed",
  cancelled: "Cancelled",
};

export const DESIGNER_WORK_STATUS_BADGE: Record<
  DesignerWorkStatusValue,
  "gold" | "info" | "success" | "rose" | "error"
> = {
  draft: "gold",
  assigned: "info",
  in_progress: "rose",
  completed: "success",
  cancelled: "error",
};

export const COMMISSION_PAYMENT_MODES = [
  { value: "cash", label: "Cash" },
  { value: "upi", label: "UPI" },
  { value: "bank_transfer", label: "Bank Transfer" },
  { value: "other", label: "Other" },
] as const;

import {
  Users,
  Package,
  Receipt,
  Truck,
  BadgePercent,
  FileSpreadsheet,
  FileText,
  MessageSquare,
  PieChart,
  Wallet,
  HardDrive,
  Settings2,
  Layers,
  type LucideIcon,
} from "lucide-react";

export interface ErpModule {
  title: string;
  description: string;
  href: string;
  icon: LucideIcon;
  badge?: string;
}

export const ERP_MODULES: ErpModule[] = [
  {
    title: "Customers",
    description: "Unlimited customer ledgers with GSTIN & debt tracking",
    href: "/admin/customers",
    icon: Users,
  },
  {
    title: "Suppliers",
    description: "Unlimited supplier database with GSTIN verification",
    href: "/admin/erp/suppliers",
    icon: Truck,
  },
  {
    title: "Inventory",
    description: "Products, metals, gemstones & stock status",
    href: "/admin/products",
    icon: Package,
  },
  {
    title: "GST / Non-GST Billing",
    description: "Generate bills with discounts, charges & payment modes",
    href: "/admin/bills/new",
    icon: Receipt,
  },
  {
    title: "All Bills",
    description: "Search, export Excel & download invoice PDFs",
    href: "/admin/bills",
    icon: FileText,
  },
  {
    title: "Item & Ledger Import/Export",
    description: "Excel import/export for products, customers & suppliers",
    href: "/admin/erp/import-export",
    icon: FileSpreadsheet,
  },
  {
    title: "Bulk Item Update",
    description: "Update prices, stock flags & GST fields in bulk",
    href: "/admin/erp/bulk-update",
    icon: Layers,
  },
  {
    title: "Invoice Settings",
    description: "Logo, signature, QR, template & paper size",
    href: "/admin/erp/invoice-settings",
    icon: Settings2,
  },
  {
    title: "GST Reports",
    description: "Taxable sales, GST collected & bill-wise GST summary",
    href: "/admin/erp/reports/gst",
    icon: BadgePercent,
  },
  {
    title: "Financial Reports",
    description: "Sales, payments, dues & payment-mode breakdown",
    href: "/admin/erp/reports/financial",
    icon: PieChart,
  },
  {
    title: "SMS on Sale",
    description: "Configure customer SMS alerts after billing",
    href: "/admin/erp/sms",
    icon: MessageSquare,
  },
  {
    title: "Backup Center",
    description: "Download backups & Google Drive backup settings",
    href: "/admin/erp/backup",
    icon: HardDrive,
  },
  {
    title: "Offline / Counter Sales",
    description: "In-store orders with printable bills",
    href: "/admin/orders/offline",
    icon: Wallet,
  },
];

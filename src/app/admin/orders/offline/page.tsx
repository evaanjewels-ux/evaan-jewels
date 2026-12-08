import type { Metadata } from "next";
import BillForm from "@/components/admin/BillForm";

export const metadata: Metadata = {
  title: "Create Offline Order | Evaan Jewels",
  description: "Create an in-store offline order from available stock and print the bill",
};

export default function OfflineOrderPage() {
  return <BillForm mode="offline" />;
}

"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Breadcrumb } from "@/components/shared/Breadcrumb";
import { Card } from "@/components/ui/Card";
import { ERP_MODULES } from "@/constants/erp";
import { staggerContainer, staggerItem } from "@/lib/animations";

export default function ErpHubPage() {
  return (
    <div className="space-y-6">
      <Breadcrumb
        items={[
          { label: "Dashboard", href: "/admin/dashboard" },
          { label: "ERP" },
        ]}
      />

      <div>
        <h1 className="text-2xl font-heading font-bold text-charcoal-700">
          Evaan ERP
        </h1>
        <p className="text-sm text-charcoal-400 mt-1">
          Billing, inventory, ledgers, GST reports, SMS & backups — jewellery counter ready
        </p>
      </div>

      <motion.div
        variants={staggerContainer}
        initial="initial"
        animate="animate"
        className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3"
      >
        {ERP_MODULES.map((mod) => {
          const Icon = mod.icon;
          return (
            <motion.div key={mod.href} variants={staggerItem}>
              <Link href={mod.href}>
                <Card className="h-full p-5 hover:border-gold-200 hover:shadow-card-hover transition-all">
                  <div className="flex items-start gap-3">
                    <div className="h-11 w-11 rounded-xl bg-gold-50 text-gold-700 flex items-center justify-center shrink-0">
                      <Icon size={20} />
                    </div>
                    <div className="min-w-0">
                      <h2 className="font-semibold text-charcoal-700">{mod.title}</h2>
                      <p className="text-xs text-charcoal-400 mt-1 leading-relaxed">
                        {mod.description}
                      </p>
                    </div>
                  </div>
                </Card>
              </Link>
            </motion.div>
          );
        })}
      </motion.div>
    </div>
  );
}

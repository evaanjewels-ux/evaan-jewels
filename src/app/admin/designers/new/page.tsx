"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { Card, CardHeader, CardTitle } from "@/components/ui/Card";
import { Breadcrumb } from "@/components/shared/Breadcrumb";

const schema = z.object({
  name: z.string().min(1, "Name is required"),
  phone: z.string().optional().default(""),
  email: z.string().email("Invalid email").optional().or(z.literal("")),
  specialty: z.string().optional().default(""),
  notes: z.string().optional().default(""),
});

type FormValues = z.output<typeof schema>;

export default function NewDesignerPage() {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(schema) as any,
    defaultValues: {
      name: "",
      phone: "",
      email: "",
      specialty: "",
      notes: "",
    },
  });

  const onSubmit = async (values: FormValues) => {
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/designers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = await res.json();
      if (data.success) {
        toast.success("Designer added");
        router.push(`/admin/designers/${data.data._id}`);
      } else {
        toast.error(data.error || "Failed to create designer");
      }
    } catch {
      toast.error("Failed to create designer");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <Breadcrumb
        items={[
          { label: "Dashboard", href: "/admin/dashboard" },
          { label: "Designers", href: "/admin/designers" },
          { label: "Add Designer" },
        ]}
      />
      <div>
        <h1 className="text-2xl font-heading font-bold text-charcoal-700">
          Add Designer
        </h1>
        <p className="text-sm text-charcoal-400 mt-1">
          Designers receive printable work sheets without customer or price details
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)}>
        <Card>
          <CardHeader>
            <CardTitle>Designer details</CardTitle>
          </CardHeader>
          <div className="px-4 pb-4 md:px-6 md:pb-6 space-y-4">
            <Input
              label="Name *"
              placeholder="Designer name"
              error={errors.name?.message}
              {...register("name")}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Phone" placeholder="Phone number" {...register("phone")} />
              <Input
                label="Email"
                type="email"
                placeholder="email@example.com"
                error={errors.email?.message}
                {...register("email")}
              />
            </div>
            <Input
              label="Specialty"
              placeholder="e.g. CAD, Casting, Setting, Polishing"
              {...register("specialty")}
            />
            <Textarea
              label="Notes"
              rows={3}
              placeholder="Internal notes about this designer"
              {...register("notes")}
            />
            <div className="flex gap-2 pt-2">
              <Button type="submit" variant="primary" disabled={isSubmitting}>
                {isSubmitting ? "Saving…" : "Save Designer"}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => router.push("/admin/designers")}
              >
                Cancel
              </Button>
            </div>
          </div>
        </Card>
      </form>
    </div>
  );
}

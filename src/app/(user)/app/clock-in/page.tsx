"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Building2, Laptop, Plane, MapPin } from "lucide-react";
import type { WorkArrangement } from "@prisma/client";
import { BackButton } from "@/components/ui/back-button";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { Banner } from "@/components/ui/banner";
import { cn } from "@/lib/cn";

const ARRANGEMENTS: Array<{
  value: WorkArrangement;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
  { value: "OFFICE", label: "Office", Icon: Building2 },
  { value: "REMOTE", label: "Remote", Icon: Laptop },
  { value: "BUSINESS_TRIP", label: "Business Trip", Icon: Plane },
  { value: "FIELD", label: "Field", Icon: MapPin },
];

export default function ClockInPage() {
  const router = useRouter();
  const [arrangement, setArrangement] = React.useState<WorkArrangement>("OFFICE");
  const [notes, setNotes] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/attendance/clock-in", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workArrangement: arrangement, notes }),
      });

      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Unable to clock in.");
        setLoading(false);
        return;
      }

      router.push("/app?clockedIn=1");
      router.refresh();
    } catch {
      setError("Network error while clocking in. Please try again.");
      setLoading(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <BackButton />
        <div>
          <h1 className="text-xl font-semibold text-ops-text">Clock In</h1>
          <p className="text-xs text-ops-text-muted">
            Select your work arrangement to start today&apos;s shift.
          </p>
        </div>
      </div>

      {error && <Banner variant="error">{error}</Banner>}

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="space-y-2.5">
          <span className="block text-sm font-medium text-ops-text">Work Arrangement</span>
          <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label="Work Arrangement">
            {ARRANGEMENTS.map(({ value, label, Icon }) => {
              const selected = arrangement === value;
              return (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setArrangement(value)}
                  className={cn(
                    "flex min-h-[104px] flex-col items-center justify-center gap-2 rounded-2xl border p-4 text-sm font-medium transition-colors cursor-pointer",
                    selected
                      ? "border-ops-accent bg-ops-tint-soft text-ops-primary shadow-sm"
                      : "border-ops-border bg-ops-surface text-ops-text-muted hover:border-ops-accent/50 hover:text-ops-text"
                  )}
                >
                  <Icon className="h-6 w-6" aria-hidden="true" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <Textarea
          label="Additional Notes"
          placeholder="Add optional notes..."
          maxLength={500}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          helperText={`${notes.length}/500 characters`}
        />

        <Button type="submit" size="lg" className="w-full" loading={loading}>
          Submit Clock In
        </Button>
      </form>
    </div>
  );
}

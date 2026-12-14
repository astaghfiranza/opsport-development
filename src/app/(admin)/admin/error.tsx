"use client";

import { AdminShell } from "@/components/shell/admin-shell";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <AdminShell title="Error" subtitle="Unable to load admin view">
      <div className="space-y-4">
        <Banner variant="error" title="Something went wrong">
          {error.message || "Unable to load this Admin/HR view."}
        </Banner>
        <Button variant="secondary" onClick={reset}>
          Try Again
        </Button>
      </div>
    </AdminShell>
  );
}

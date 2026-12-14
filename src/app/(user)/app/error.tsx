"use client";

import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";

export default function UserError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="space-y-4 py-6">
      <Banner variant="error" title="Something went wrong">
        {error.message || "Unable to load this page."}
      </Banner>
      <Button variant="secondary" onClick={reset}>
        Try Again
      </Button>
    </div>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";

export function BackButton({ onClick }: { onClick?: () => void }) {
  const router = useRouter();

  return (
    <button
      type="button"
      onClick={onClick ?? (() => router.back())}
      aria-label="Go back"
      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-ops-surface border border-ops-border text-ops-text hover:bg-ops-tint-neutral transition-colors cursor-pointer"
    >
      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
    </button>
  );
}

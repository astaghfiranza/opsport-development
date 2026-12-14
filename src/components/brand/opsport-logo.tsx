import { cn } from "@/lib/cn";

interface OpsPortLogoProps {
  variant?: "color" | "white";
  showWordmark?: boolean;
  size?: number;
  className?: string;
}

/**
 * OpsPort segmented ring mark matching Figma Guidelines (1:1426).
 */
export function OpsPortLogo({
  variant = "color",
  showWordmark = true,
  size = 28,
  className,
}: OpsPortLogoProps) {
  const primary = variant === "white" ? "#FFFFFF" : "#0D47A1";
  const accent = variant === "white" ? "rgba(255,255,255,0.65)" : "#2196F3";

  return (
    <span className={cn("inline-flex items-center gap-2 select-none", className)}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <path
          d="M16 4C9.37258 4 4 9.37258 4 16C4 22.6274 9.37258 28 16 28C21.3756 28 25.9247 24.465 27.4488 19.6"
          stroke={primary}
          strokeWidth="4.5"
          strokeLinecap="round"
        />
        <path
          d="M27.6 13.4C26.5284 8.39372 22.4063 4.53963 17.3 4.08"
          stroke={accent}
          strokeWidth="4.5"
          strokeLinecap="round"
        />
      </svg>
      {showWordmark && (
        <span
          className={cn(
            "text-lg font-semibold tracking-tight",
            variant === "white" ? "text-white" : "text-ops-text"
          )}
        >
          OpsPort
        </span>
      )}
    </span>
  );
}

import * as React from "react";
import { cn } from "@/lib/cn";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, error, helperText, id, ...props }, ref) => {
    const generatedId = React.useId();
    const inputId = id ?? generatedId;

    return (
      <div className="flex flex-col gap-1.5">
        {label && (
          <label htmlFor={inputId} className="text-sm font-medium text-ops-text">
            {label}
          </label>
        )}
        <input
          ref={ref}
          id={inputId}
          aria-invalid={Boolean(error) || undefined}
          className={cn(
            "min-h-[44px] w-full rounded-xl border bg-ops-surface px-3.5 py-2.5 text-sm text-ops-text placeholder:text-ops-text-muted/70 transition-colors",
            error ? "border-ops-danger" : "border-ops-border focus:border-ops-accent",
            className
          )}
          {...props}
        />
        {error ? (
          <p className="text-xs text-ops-danger" role="alert">
            {error}
          </p>
        ) : helperText ? (
          <p className="text-xs text-ops-text-muted">{helperText}</p>
        ) : null}
      </div>
    );
  }
);
Input.displayName = "Input";

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  helperText?: string;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, label, error, helperText, id, ...props }, ref) => {
    const generatedId = React.useId();
    const inputId = id ?? generatedId;

    return (
      <div className="flex flex-col gap-1.5">
        {label && (
          <label htmlFor={inputId} className="text-sm font-medium text-ops-text">
            {label}
          </label>
        )}
        <textarea
          ref={ref}
          id={inputId}
          aria-invalid={Boolean(error) || undefined}
          className={cn(
            "min-h-[108px] w-full rounded-2xl border bg-ops-surface p-3.5 text-sm text-ops-text placeholder:text-ops-text-muted/70 transition-colors resize-y",
            error ? "border-ops-danger" : "border-ops-border focus:border-ops-accent",
            className
          )}
          {...props}
        />
        {error ? (
          <p className="text-xs text-ops-danger" role="alert">
            {error}
          </p>
        ) : helperText ? (
          <p className="text-xs text-ops-text-muted">{helperText}</p>
        ) : null}
      </div>
    );
  }
);
Textarea.displayName = "Textarea";

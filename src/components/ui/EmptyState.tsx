import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface EmptyStateProps {
  icon?: ReactNode;
  eyebrow?: string;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
  compact?: boolean;
}

export function EmptyState({
  icon,
  eyebrow,
  title,
  description,
  action,
  className,
  compact = false,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-[28px] border border-dashed border-[var(--line-strong)] bg-[var(--surface-soft)] px-6 text-center",
        compact ? "py-8" : "py-14",
        className,
      )}
    >
      {icon && (
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[var(--surface)] text-[var(--accent-strong)] shadow-soft">
          {icon}
        </div>
      )}
      {eyebrow && <p className="label mb-2">{eyebrow}</p>}
      <h3 className="font-display text-2xl text-[var(--ink)]">{title}</h3>
      {description && (
        <p className="mt-2 max-w-md text-sm leading-relaxed text-[var(--muted)]">{description}</p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function LoadingBlock({ label = "载入中…" }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-20 text-[var(--muted)]">
      <div className="mlu-loader" aria-hidden>
        <span />
        <span />
        <span />
      </div>
      <p className="text-sm">{label}</p>
    </div>
  );
}

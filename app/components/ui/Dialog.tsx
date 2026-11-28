"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import clsx from "clsx";

export function Dialog({
  open,
  onClose,
  eyebrow,
  title,
  children,
  footer,
  width = "max-w-[480px]",
}: {
  open: boolean;
  onClose: () => void;
  eyebrow?: string;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  width?: string;
}) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    previousFocus.current = document.activeElement as HTMLElement | null;
    const panel = panelRef.current;
    const focusable = panel?.querySelector<HTMLElement>(
      "input, select, textarea, button, [href], [tabindex]:not([tabindex='-1'])",
    );
    focusable?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
      if (event.key !== "Tab" || !panel) return;
      const items = Array.from(
        panel.querySelectorAll<HTMLElement>(
          "input, select, textarea, button, [href], [tabindex]:not([tabindex='-1'])",
        ),
      ).filter((item) => !item.hasAttribute("disabled"));
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = originalOverflow;
      previousFocus.current?.focus();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[120] flex items-start justify-center overflow-y-auto bg-ink/45 px-4 py-10 sm:items-center">
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={clsx(
          "w-full animate-rise rounded-sm border border-line bg-paper-2 shadow-[0_30px_90px_rgba(23,22,20,0.22)]",
          width,
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
          <div>
            {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
            <h2
              id={titleId}
              className="mt-1 font-display text-[24px] leading-tight tracking-[-0.03em]"
            >
              {title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="mt-0.5 flex h-7 w-7 items-center justify-center rounded-xs text-muted transition-colors hover:bg-sand-2 hover:text-ink focus-ring"
          >
            <X size={14} />
          </button>
        </div>
        <div className="px-5 py-4">{children}</div>
        {footer ? (
          <div className="flex flex-col-reverse gap-2 border-t border-line px-5 py-4 sm:flex-row sm:justify-end">
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  );
}

export type ConfirmDetail = { label: string; value: string };

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  eyebrow = "Confirm action",
  title,
  body,
  details,
  confirmLabel,
  variant = "primary",
  pending = false,
  children,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  eyebrow?: string;
  title: string;
  body: string;
  details?: ConfirmDetail[];
  confirmLabel: string;
  variant?: "primary" | "oxide";
  pending?: boolean;
  children?: ReactNode;
}) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      eyebrow={eyebrow}
      title={title}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 items-center justify-center rounded-xs border border-line-strong px-3.5 text-[12px] font-medium text-ink transition-colors hover:bg-sand-2 focus-ring"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={pending}
            data-testid="confirm-action"
            aria-busy={pending || undefined}
            className={clsx(
              "inline-flex h-9 items-center justify-center gap-2 rounded-xs px-3.5 text-[12px] font-medium transition-colors focus-ring disabled:cursor-not-allowed disabled:bg-muted",
              variant === "oxide"
                ? "bg-oxide text-cream hover:bg-oxide-ink"
                : "bg-ink text-cream hover:bg-ink-2",
            )}
          >
            {pending ? (
              <span className="inline-block h-3 w-3 animate-spin rounded-full border border-current border-t-transparent" />
            ) : null}
            {confirmLabel}
          </button>
        </>
      }
    >
      <p className="text-[12px] leading-relaxed text-ink-2">{body}</p>
      {details && details.length > 0 ? (
        <dl className="mt-3 border-t border-line">
          {details.map((detail) => (
            <div
              key={detail.label}
              className="flex items-start justify-between gap-4 border-b border-line py-2 last:border-b-0"
            >
              <dt className="text-[10px] font-medium uppercase tracking-[0.08em] text-muted">
                {detail.label}
              </dt>
              <dd className="font-mono text-right text-[12px] text-ink">
                {detail.value}
              </dd>
            </div>
          ))}
        </dl>
      ) : null}
      {children ? <div className="mt-3">{children}</div> : null}
    </Dialog>
  );
}

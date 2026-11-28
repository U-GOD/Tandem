"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

export function CopyButton({
  value,
  label = "Copy",
  className,
}: {
  value: string;
  label?: string;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          window.setTimeout(() => setCopied(false), 1400);
        } catch {
          // Clipboard access can be denied; the value stays selectable.
        }
      }}
      aria-label={copied ? "Copied" : label}
      title={copied ? "Copied" : label}
      className={
        className ??
        "inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-xs text-muted transition-colors hover:bg-sand-2 hover:text-ink focus-ring"
      }
    >
      {copied ? <Check size={11} /> : <Copy size={11} />}
    </button>
  );
}

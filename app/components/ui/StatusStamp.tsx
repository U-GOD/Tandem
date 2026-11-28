import clsx from "clsx";

const statusMap: Record<string, { label: string; tone: "plain" | "quiet" | "seal" }> = {
  Funding: { label: "Funding", tone: "quiet" },
  Active: { label: "Active", tone: "plain" },
  Buyout: { label: "Exit open", tone: "seal" },
  Committing: { label: "Commit open", tone: "seal" },
  Revealing: { label: "Reveal open", tone: "seal" },
  "Reveal closed": { label: "Reveal closed", tone: "quiet" },
  Settled: { label: "Settled", tone: "plain" },
  Cancelled: { label: "Cancelled", tone: "quiet" },
  Pending: { label: "Pending", tone: "quiet" },
  Paid: { label: "Paid", tone: "plain" },
  Exiting: { label: "Exiting", tone: "seal" },
  Exited: { label: "Exited", tone: "quiet" },
  Won: { label: "Won", tone: "plain" },
  Revealed: { label: "Revealed", tone: "plain" },
  Committed: { label: "Sealed", tone: "quiet" },
  Refunded: { label: "Refunded", tone: "quiet" },
  Confirmed: { label: "Confirmed", tone: "plain" },
  Failed: { label: "Failed", tone: "seal" },
  Draft: { label: "Draft", tone: "quiet" },
  Dissolved: { label: "Dissolved", tone: "quiet" },
  Approved: { label: "Approved", tone: "plain" },
  Proposed: { label: "Proposed", tone: "quiet" },
  Ready: { label: "Ready", tone: "seal" },
  Executed: { label: "Executed", tone: "plain" },
  Complete: { label: "Complete", tone: "quiet" },
};

const toneClasses = {
  plain: "text-ink",
  quiet: "text-muted",
  seal: "text-seal-ink",
};

export function StatusStamp({
  status,
  compact = false,
  className,
}: {
  status: string;
  compact?: boolean;
  className?: string;
}) {
  const entry = statusMap[status] ?? {
    label: status,
    tone: "quiet" as const,
  };

  return (
    <span
      className={clsx(
        "inline-block whitespace-nowrap font-medium uppercase",
        compact
          ? "text-[8px] tracking-[0.09em]"
          : "text-[9px] tracking-[0.1em]",
        toneClasses[entry.tone],
        className,
      )}
    >
      {entry.label}
    </span>
  );
}

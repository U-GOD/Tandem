import clsx from "clsx";

type Tone = "neutral" | "moss" | "oxide" | "brass";

const statusMap: Record<string, { label: string; tone: Tone; filled?: boolean }> = {
  Funding: { label: "Funding", tone: "brass" },
  Active: { label: "Active", tone: "moss" },
  Buyout: { label: "Exit open", tone: "oxide", filled: true },
  Committing: { label: "Commit open", tone: "oxide", filled: true },
  Revealing: { label: "Reveal open", tone: "oxide", filled: true },
  Settled: { label: "Settled", tone: "moss" },
  Cancelled: { label: "Cancelled", tone: "neutral" },
  Pending: { label: "Pending", tone: "brass" },
  Paid: { label: "Paid", tone: "moss" },
  Exiting: { label: "Exiting", tone: "oxide" },
  Exited: { label: "Exited", tone: "neutral" },
  Won: { label: "Won", tone: "moss" },
  Revealed: { label: "Revealed", tone: "moss" },
  Committed: { label: "Sealed", tone: "neutral" },
  Refunded: { label: "Refunded", tone: "neutral" },
  Confirmed: { label: "Confirmed", tone: "moss" },
  Failed: { label: "Failed", tone: "oxide" },
  Draft: { label: "Draft", tone: "neutral" },
};

const toneClasses: Record<Tone, string> = {
  neutral: "border-line-strong bg-paper text-muted",
  moss: "border-moss/30 bg-moss-soft text-moss-ink",
  oxide: "border-oxide/30 bg-oxide-soft text-oxide-ink",
  brass: "border-brass/30 bg-brass-soft text-brass",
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
    tone: "neutral" as Tone,
  };
  const filled = entry.filled && !compact;
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1 rounded-xs border font-medium uppercase",
        compact
          ? "px-1 py-0.5 text-[8px] tracking-[0.07em]"
          : "px-1.5 py-0.5 text-[9px] tracking-[0.08em]",
        filled
          ? "border-oxide bg-oxide text-cream"
          : toneClasses[entry.tone],
        className,
      )}
    >
      <span
        className={clsx(
          "inline-block rounded-full bg-current",
          compact ? "h-0.5 w-0.5" : "h-1 w-1",
        )}
      />
      {entry.label}
    </span>
  );
}

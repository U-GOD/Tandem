import clsx from "clsx";

const styles: Record<string, string> = {
  Funding: "bg-sand-2 text-ink-2 border-line-strong",
  Active: "bg-olive/10 text-olive border-olive/30",
  Buyout: "bg-terracotta/10 text-terracotta border-terracotta/30",
  Settled: "bg-sand-2 text-muted border-line",
  Cancelled: "bg-sand-2 text-muted border-line",
  Committing: "bg-terracotta/10 text-terracotta border-terracotta/30",
  Revealing: "bg-terracotta/10 text-terracotta border-terracotta/30",
  Pending: "bg-sand-2 text-ink-2 border-line-strong",
  Paid: "bg-olive/10 text-olive border-olive/30",
  Exiting: "bg-sand-2 text-ink-2 border-line-strong",
  Exited: "bg-sand-2 text-muted border-line",
  Won: "bg-olive/10 text-olive border-olive/30",
  Revealed: "bg-olive/10 text-olive border-olive/30",
  Committed: "bg-sand-2 text-ink-2 border-line-strong",
  Refunded: "bg-sand-2 text-muted border-line",
};

export function StatusBadge({
  status,
  className,
  tone = "default",
}: {
  status: string;
  className?: string;
  tone?: "default" | "image";
}) {
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.1em]",
        styles[status] ?? "bg-sand-2 text-muted border-line",
        tone === "image" && "!border-line-strong/60 !bg-paper/95 !text-ink backdrop-blur-[2px]",
        className,
      )}
    >
      <span className="h-1 w-1 rounded-full bg-current" />
      {status}
    </span>
  );
}

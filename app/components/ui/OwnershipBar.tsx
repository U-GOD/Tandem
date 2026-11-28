import clsx from "clsx";
import { formatBps } from "@/lib/format";

export type OwnershipSlice = {
  label: string;
  shareBps: number;
  color: string;
};

export function OwnershipBar({
  members,
  showLegend = true,
  className,
}: {
  members: OwnershipSlice[];
  showLegend?: boolean;
  className?: string;
}) {
  const total = members.reduce((sum, member) => sum + member.shareBps, 0);
  const slices =
    total > 0
      ? members
      : [{ label: "Unallocated", shareBps: 10_000, color: "#d5ccbe" }];

  return (
    <div className={className}>
      <div
        className="flex h-2.5 w-full overflow-hidden border border-line bg-sand"
        role="img"
        aria-label={`Ownership: ${slices
          .map((slice) => `${slice.label} ${(slice.shareBps / 100).toFixed(1)} percent`)
          .join(", ")}`}
      >
        {slices.map((slice, index) => (
          <span
            key={`${slice.label}-${index}`}
            className="h-full border-r border-paper last:border-r-0"
            style={{
              width: `${slice.shareBps / 100}%`,
              backgroundColor: slice.color,
            }}
            title={`${slice.label} ${formatBps(slice.shareBps)}`}
          />
        ))}
      </div>
      {showLegend ? (
        <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1.5">
          {slices.map((slice, index) => (
            <div
              key={`${slice.label}-legend-${index}`}
              className="flex items-center gap-1.5"
            >
              <span
                className={clsx("h-1.5 w-1.5 rounded-full")}
                style={{ backgroundColor: slice.color }}
              />
              <span className="text-[11px] text-ink-2">{slice.label}</span>
              <span className="font-mono text-[10px] text-muted">
                {formatBps(slice.shareBps)}
              </span>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

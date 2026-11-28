import clsx from "clsx";

export type ShareSlice = {
  label: string;
  shareBps: number;
  color?: string;
};

const DEFAULT_COLORS = ["#b85438", "#65705a", "#171512", "#c7a17a", "#87917a"];

function polarToCartesian(
  cx: number,
  cy: number,
  radius: number,
  angleDeg: number,
) {
  const angleRad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + radius * Math.cos(angleRad),
    y: cy + radius * Math.sin(angleRad),
  };
}

function describeArc(
  cx: number,
  cy: number,
  radius: number,
  startAngle: number,
  endAngle: number,
) {
  const start = polarToCartesian(cx, cy, radius, endAngle);
  const end = polarToCartesian(cx, cy, radius, startAngle);
  const largeArcFlag = endAngle - startAngle <= 180 ? "0" : "1";
  return [
    "M",
    start.x,
    start.y,
    "A",
    radius,
    radius,
    0,
    largeArcFlag,
    0,
    end.x,
    end.y,
  ].join(" ");
}

export function ShareRing({
  members,
  size = 220,
  stroke = 16,
  centerValue,
  centerLabel,
  className,
}: {
  members: ShareSlice[];
  size?: number;
  stroke?: number;
  centerValue?: string;
  centerLabel?: string;
  className?: string;
}) {
  const radius = (size - stroke) / 2;
  const center = size / 2;
  const total = members.reduce((sum, member) => sum + member.shareBps, 0);
  const slices =
    total > 0
      ? members
      : [{ label: "Unallocated", shareBps: 10_000, color: "#e7dccb" }];

  return (
    <div
      className={clsx("relative inline-flex items-center justify-center", className)}
      style={{ width: size, height: size }}
      role="img"
      aria-label={`Ownership: ${members
        .map((member) => `${member.label} ${(member.shareBps / 100).toFixed(1)}%`)
        .join(", ")}`}
    >
      <svg width={size} height={size} className="-rotate-0">
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke="#e7dccb"
          strokeWidth={stroke}
        />
        {slices.length === 1 && slices[0].shareBps >= 10_000 ? (
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke={slices[0].color ?? DEFAULT_COLORS[0]}
            strokeWidth={stroke}
          />
        ) : (
          (() => {
            let cursor = 0;
            return slices.map((slice, index) => {
              const share = Math.max(0, Math.min(10_000, slice.shareBps));
              const start = (cursor / 10_000) * 360;
              const end = ((cursor + share) / 10_000) * 360;
              cursor += share;
              if (share <= 0) return null;
              const gap = slices.length > 1 ? 1.2 : 0;
              const path = describeArc(
                center,
                center,
                radius,
                start + gap,
                Math.max(start + gap, end - gap),
              );
              return (
                <path
                  key={`${slice.label}-${index}`}
                  d={path}
                  fill="none"
                  stroke={slice.color ?? DEFAULT_COLORS[index % DEFAULT_COLORS.length]}
                  strokeWidth={stroke}
                  strokeLinecap="butt"
                />
              );
            });
          })()
        )}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-mono text-[20px] leading-none tracking-[-0.04em]">
          {centerValue ?? "100%"}
        </span>
        {centerLabel ? (
          <span className="mt-1.5 max-w-[120px] font-mono text-[9px] uppercase leading-tight tracking-[0.12em] text-muted">
            {centerLabel}
          </span>
        ) : null}
      </div>
    </div>
  );
}

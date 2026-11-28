"use client";

import { useEffect, useState } from "react";

function format(value: number): string {
  if (value <= 0) return "00:00";
  const hours = Math.floor(value / 3600);
  const minutes = Math.floor((value % 3600) / 60);
  const seconds = value % 60;
  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, "0")}:${seconds
      .toString()
      .padStart(2, "0")}`;
  }
  return `${minutes.toString().padStart(2, "0")}:${seconds
    .toString()
    .padStart(2, "0")}`;
}

export function Countdown({
  target,
  label,
  expiredLabel = "Closed",
  className,
}: {
  target: number | bigint;
  label: string;
  expiredLabel?: string;
  className?: string;
}) {
  const [remaining, setRemaining] = useState(() =>
    Math.max(0, Number(target) - Math.floor(Date.now() / 1000)),
  );

  useEffect(() => {
    const update = () =>
      setRemaining(Math.max(0, Number(target) - Math.floor(Date.now() / 1000)));
    update();
    const id = window.setInterval(update, 1000);
    return () => window.clearInterval(id);
  }, [target]);

  return (
    <div className={className}>
      <p className="eyebrow">{label}</p>
      <p className="mt-1 font-mono text-[18px] leading-none tracking-[-0.02em]">
        {remaining > 0 ? format(remaining) : expiredLabel}
      </p>
    </div>
  );
}

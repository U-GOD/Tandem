import clsx from "clsx";
import { shortAddress } from "@/lib/format";
import { CopyButton } from "./CopyButton";

export function Address({
  value,
  chars = 4,
  copy = false,
  className,
  full = false,
}: {
  value: string;
  chars?: number;
  copy?: boolean;
  className?: string;
  full?: boolean;
}) {
  return (
    <span className={clsx("inline-flex min-w-0 items-center gap-1", className)}>
      <span className="truncate font-mono text-[11px]" title={value}>
        {full ? value : shortAddress(value, chars)}
      </span>
      {copy ? <CopyButton value={value} label="Copy address" /> : null}
    </span>
  );
}

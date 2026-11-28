import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { RegistryRecord } from "@/lib/records";
import { StatusStamp } from "@/components/ui/StatusStamp";
import { formatDate } from "@/lib/format";

export function AssetRecord({ entries }: { entries: RegistryRecord[] }) {
  return (
    <section>
      <div className="flex items-end justify-between gap-4 border-b border-line pb-2">
        <div>
          <p className="eyebrow">Record</p>
          <h2 className="mt-1 font-display text-[23px] tracking-[-0.03em]">
            Recent entries
          </h2>
        </div>
        <Link
          href="/app/activity"
          className="inline-flex items-center gap-1 text-[10px] text-muted transition-colors hover:text-ink"
        >
          Protocol activity <ArrowUpRight size={11} />
        </Link>
      </div>
      <table className="data-table stack-table">
        <thead>
          <tr>
            <th>Date</th>
            <th>Entry</th>
            <th>Detail</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {entries.slice(0, 8).map((entry, index) => (
            <tr key={`${entry.action}-${entry.date}-${index}`}>
              <td data-label="Date" className="text-[11px] text-muted">
                {formatDate(entry.date)}
              </td>
              <td data-label="Entry" className="text-[12px] font-medium">
                {entry.action}
              </td>
              <td data-label="Detail" className="text-[11px] text-ink-2">
                {entry.detail}
              </td>
              <td data-label="Status">
                <StatusStamp status={entry.status} compact />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-2 text-[9px] leading-relaxed text-muted">
        Derived from the current on-chain accounts. Transaction signatures are
        on the activity page.
      </p>
    </section>
  );
}

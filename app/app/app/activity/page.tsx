"use client";

import { ArrowUpRight } from "lucide-react";
import { useProgramData } from "@/lib/hooks/useProgramData";
import { useActivity } from "@/lib/hooks/useActivity";
import { useSolana } from "@/app/providers";
import { StatusStamp } from "@/components/ui/StatusStamp";
import { formatDate, formatDateTime, formatInstruction } from "@/lib/format";
import { explorerTx, PROGRAM_ID } from "@/lib/constants";
import { buildRegistryRecords } from "@/lib/records";

export default function ActivityPage() {
  const { demoIdentities } = useSolana();
  const { accounts, isLoading: accountsLoading } = useProgramData();
  const activity = useActivity();

  const names: Record<string, string> = {};
  for (const identity of demoIdentities) {
    names[identity.address] = identity.name;
  }

  const entries = buildRegistryRecords(accounts, names);

  return (
    <div>
      <div className="border-b border-line pb-5">
        <p className="eyebrow">Registry</p>
        <h1 className="mt-1.5 font-display text-[38px] leading-none tracking-[-0.04em]">
          Activity
        </h1>
        <p className="mt-2 max-w-[540px] text-[12px] leading-relaxed text-muted">
          A record of what changed in the registry, followed by the latest
          transaction signatures returned by the RPC.
        </p>
      </div>

      <div className="flex items-center justify-between border-b border-line py-2.5">
        <p className="font-mono text-[10px] uppercase tracking-[0.07em] text-muted">
          {entries.length} record{entries.length === 1 ? "" : "s"} /{" "}
          {activity.rows.length} signature
          {activity.rows.length === 1 ? "" : "s"}
        </p>
        <span className="font-mono text-[10px] text-muted">
          {accountsLoading ? "Reading registry..." : "On-chain state"}
        </span>
      </div>

      <section className="pt-5">
        <div className="flex items-end justify-between border-b border-line pb-2">
          <div>
            <p className="eyebrow">Registry record</p>
            <h2 className="mt-1 font-display text-[23px] tracking-[-0.03em]">
              State changes
            </h2>
          </div>
          <p className="font-mono text-[9px] text-muted">
            Derived from current accounts
          </p>
        </div>
        {accountsLoading ? (
          <p className="py-6 text-[12px] text-muted">Reading accounts...</p>
        ) : entries.length === 0 ? (
          <p className="py-6 text-[12px] text-muted">
            No registry records yet.
          </p>
        ) : (
          <table className="data-table stack-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Action</th>
                <th>Asset</th>
                <th>Detail</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {entries.slice(0, 20).map((entry, index) => (
                <tr key={`${entry.action}-${entry.date}-${index}`}>
                  <td data-label="Date" className="text-[11px] text-muted">
                    {formatDate(entry.date)}
                  </td>
                  <td data-label="Action" className="text-[12px] font-medium">
                    {entry.action}
                  </td>
                  <td data-label="Asset" className="text-[11px] text-ink-2">
                    {entry.asset}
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
        )}
      </section>

      <section className="pt-8">
        <div className="flex items-end justify-between border-b border-line pb-2">
          <div>
            <p className="eyebrow">Signatures</p>
            <h2 className="mt-1 font-display text-[23px] tracking-[-0.03em]">
              Transaction log
            </h2>
          </div>
          <a
            href={`https://explorer.solana.com/address/${PROGRAM_ID}?cluster=devnet`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 font-mono text-[9px] text-muted hover:text-ink"
          >
            Program explorer <ArrowUpRight size={10} />
          </a>
        </div>
        {activity.isLoading ? (
          <p className="py-6 text-[12px] text-muted">Reading signatures...</p>
        ) : activity.rows.length === 0 ? (
          <div className="border-b border-line py-6">
            <p className="text-[12px] text-muted">
              No indexed signatures were returned by this RPC.
            </p>
            <p className="mt-1 max-w-[460px] text-[10px] leading-relaxed text-muted">
              The registry record above is still derived from confirmed
              on-chain accounts. On a devnet RPC with transaction history, the
              signatures appear here.
            </p>
          </div>
        ) : (
          <table className="data-table stack-table">
            <thead>
              <tr>
                <th>Time</th>
                <th>Instruction</th>
                <th>Signature</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {activity.rows.map((row) => (
                <tr key={row.signature}>
                  <td data-label="Time" className="text-[11px] text-muted">
                    {row.blockTime ? formatDateTime(row.blockTime) : "None"}
                  </td>
                  <td data-label="Instruction" className="text-[11px]">
                    {formatInstruction(row.instruction)}
                  </td>
                  <td data-label="Signature">
                    <a
                      href={explorerTx(row.signature)}
                      target="_blank"
                      rel="noreferrer"
                      className="block truncate font-mono text-[10px] text-ink-2 hover:text-ink"
                    >
                      {row.signature}
                    </a>
                  </td>
                  <td data-label="Status">
                    <StatusStamp
                      status={row.error ? "Failed" : "Confirmed"}
                      compact
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}

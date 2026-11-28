"use client";

import { address } from "@solana/kit";
import { Activity, ExternalLink } from "lucide-react";
import { useSignatures } from "@/lib/hooks/useChain";
import { explorerTx, PROGRAM_ID } from "@/lib/constants";
import { formatDateTime } from "@/lib/format";
import { EmptyPanel } from "@/components/ui/EmptyPanel";

export default function ActivityPage() {
  const signatures = useSignatures(address(PROGRAM_ID));

  return (
    <div className="space-y-6">
      <div>
        <p className="eyebrow">Activity</p>
        <h1 className="mt-2 font-display text-[clamp(2.2rem,4vw,3.4rem)] leading-[0.98] tracking-[-0.04em]">
          Protocol activity.
        </h1>
        <p className="mt-2 max-w-[520px] text-[13px] leading-relaxed text-muted">
          The latest transactions on the Tandem program. Every row is a real
          devnet signature; open it in Explorer for the full instruction trace.
        </p>
      </div>

      <section className="overflow-hidden rounded-md border border-line bg-paper-2">
        <div className="flex items-center justify-between border-b border-line px-5 py-3">
          <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted">
            Program signatures
          </p>
          <span className="font-mono text-[9px] text-muted">
            {signatures.signatures.length} rows
          </span>
        </div>
        {signatures.isLoading ? (
          <div className="space-y-2 p-5">
            {[0, 1, 2, 3].map((index) => (
              <div
                key={index}
                className="h-8 animate-pulse rounded bg-sand"
              />
            ))}
          </div>
        ) : signatures.signatures.length === 0 ? (
          <div className="p-5">
            <EmptyPanel
              icon={Activity}
              title="No activity yet."
              body="Create a tandem or run the seed script to populate the devnet program."
            />
          </div>
        ) : (
          <div className="divide-y divide-line">
            {signatures.signatures.map((signature) => (
              <a
                key={signature.signature}
                href={explorerTx(signature.signature)}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-sand-2/50"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      signature.err ? "bg-terracotta" : "bg-olive"
                    }`}
                  />
                  <span className="truncate font-mono text-[11px]">
                    {signature.signature}
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-3 font-mono text-[9px] text-muted">
                  <span>
                    {signature.blockTime
                      ? formatDateTime(signature.blockTime)
                      : `slot ${signature.slot.toString()}`}
                  </span>
                  <ExternalLink size={11} />
                </div>
              </a>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

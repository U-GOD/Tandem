"use client";

import type { Address } from "@solana/kit";
import type { BidRow } from "@/lib/types";
import { StatusStamp } from "@/components/ui/StatusStamp";
import { formatUsdc, shortAddress } from "@/lib/format";
import { PAYMENT_SYMBOL } from "@/lib/constants";

export function BidBook({
  bids,
  highestBidder,
  showAmounts,
  names,
  myAddress,
}: {
  bids: BidRow[];
  highestBidder: Address | null;
  showAmounts: boolean;
  names: Record<string, string>;
  myAddress: Address | null;
}) {
  const sorted = [...bids].sort((a, b) => {
    if (showAmounts) {
      const difference =
        Number(b.data.revealedAmount) - Number(a.data.revealedAmount);
      if (difference !== 0) return difference;
    }
    return 0;
  });

  return (
    <div>
      <div className="flex items-center justify-between border-b border-line pb-2">
        <p className="eyebrow">Bid book</p>
        <span className="font-mono text-[10px] text-muted">{bids.length}</span>
      </div>
      {sorted.length === 0 ? (
        <p className="py-4 text-[11px] leading-relaxed text-muted">
          No bids yet. The first sealed bid opens the market.
        </p>
      ) : (
        <table className="data-table stack-table">
          <thead>
            <tr>
              <th>Bidder</th>
              <th>Status</th>
              <th className="right">Amount</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((bid) => {
              const highest =
                showAmounts &&
                highestBidder === bid.data.bidder &&
                bid.data.revealedAmount > 0n;
              return (
                <tr key={bid.address}>
                  <td data-label="Bidder">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] font-medium">
                        {names[bid.data.bidder] ??
                          shortAddress(bid.data.bidder, 4)}
                      </span>
                      {bid.data.bidder === myAddress ? (
                        <span className="font-mono text-[8px] uppercase tracking-[0.06em] text-muted">
                          you
                        </span>
                      ) : null}
                      {highest ? (
                        <span className="font-mono text-[8px] uppercase tracking-[0.06em] text-oxide-ink">
                          highest
                        </span>
                      ) : null}
                    </div>
                  </td>
                  <td data-label="Status">
                    <StatusStamp status={bid.data.status} compact />
                  </td>
                  <td data-label="Amount" className="right font-mono">
                    {showAmounts && bid.data.revealedAmount > 0n ? (
                      <span>
                        {formatUsdc(bid.data.revealedAmount)}{" "}
                        <span className="text-[9px] text-muted">
                          {PAYMENT_SYMBOL}
                        </span>
                      </span>
                    ) : (
                      <span className="text-[10px] text-muted">Sealed</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
      <p className="mt-2 text-[9px] leading-relaxed text-muted">
        {showAmounts
          ? "Amounts shown are revealed bids. Unrevealed commitments can be refunded after the reveal deadline."
          : "Amounts stay sealed until the commit window closes."}
      </p>
    </div>
  );
}

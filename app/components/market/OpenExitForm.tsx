"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { ConfirmDialog } from "@/components/ui/Dialog";
import { formatBps, formatUsdc, usdcInput, usdcToBase } from "@/lib/format";
import { PAYMENT_SYMBOL } from "@/lib/constants";

export function OpenExitForm({
  shareBps,
  statedShareValue,
  onOpen,
  pending,
}: {
  shareBps: number;
  statedShareValue: bigint;
  onOpen: (
    reserve: bigint,
    commitSeconds: number,
    revealSeconds: number,
  ) => Promise<void>;
  pending: boolean;
}) {
  const [reserve, setReserve] = useState(() => usdcInput(statedShareValue));
  const [commitSeconds, setCommitSeconds] = useState("60");
  const [revealSeconds, setRevealSeconds] = useState("60");
  const [error, setError] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);

  const reserveBase = usdcToBase(reserve);
  const commit = Number(commitSeconds);
  const reveal = Number(revealSeconds);

  const submit = () => {
    setError(null);
    if (reserveBase <= 0n) {
      setError("Set a reserve above zero.");
      return;
    }
    if (
      !Number.isInteger(commit) ||
      !Number.isInteger(reveal) ||
      commit < 30 ||
      reveal < 30
    ) {
      setError("Both windows must be at least 30 seconds.");
      return;
    }
    setConfirm(true);
  };

  return (
    <>
      <div className="space-y-4">
        <p className="text-[12px] leading-relaxed text-ink-2">
          No exit is open. Set a reserve and open a sealed-bid window. Your{" "}
          {formatBps(shareBps)} share is locked until the market settles.
        </p>
        <div>
          <Field
            label={`Reserve price (${PAYMENT_SYMBOL})`}
            htmlFor="reserve-price"
            hint={`Stated share value: ${formatUsdc(statedShareValue)} ${PAYMENT_SYMBOL}. This is calculated from the asset value and your share.`}
            error={error ?? undefined}
          >
            <input
              id="reserve-price"
              className="field-input font-mono"
              value={reserve}
              onChange={(event) => setReserve(event.target.value)}
              inputMode="decimal"
              aria-invalid={Boolean(error) || undefined}
              data-testid="reserve-price"
            />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Commit window" htmlFor="commit-seconds" hint="Seconds">
            <input
              id="commit-seconds"
              className="field-input font-mono"
              value={commitSeconds}
              onChange={(event) => setCommitSeconds(event.target.value)}
              inputMode="numeric"
              data-testid="commit-seconds"
            />
          </Field>
          <Field label="Reveal window" htmlFor="reveal-seconds" hint="Seconds">
            <input
              id="reveal-seconds"
              className="field-input font-mono"
              value={revealSeconds}
              onChange={(event) => setRevealSeconds(event.target.value)}
              inputMode="numeric"
              data-testid="reveal-seconds"
            />
          </Field>
        </div>
        <Button
          type="button"
          variant="oxide"
          className="w-full"
          onClick={submit}
          disabled={pending}
          data-testid="request-exit"
        >
          Open exit market
        </Button>
      </div>

      <ConfirmDialog
        open={confirm}
        onClose={() => setConfirm(false)}
        eyebrow="Open exit"
        title="Lock this share?"
        body="The reserve is the minimum valid bid. The share cannot be spent or transferred while the market is open. Bids stay sealed until the commit window closes."
        details={[
          { label: "Reserve", value: `${formatUsdc(reserveBase)} ${PAYMENT_SYMBOL}` },
          { label: "Share", value: formatBps(shareBps) },
          { label: "Commit window", value: `${commit} seconds` },
          { label: "Reveal window", value: `${reveal} seconds` },
        ]}
        confirmLabel="Open exit"
        variant="oxide"
        pending={pending}
        onConfirm={async () => {
          try {
            await onOpen(reserveBase, commit, reveal);
            setConfirm(false);
          } catch {
            // The transaction receipt shows the failure.
          }
        }}
      />
    </>
  );
}

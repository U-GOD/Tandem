"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { ConfirmDialog } from "@/components/ui/Dialog";
import { formatUsdc, usdcInput, usdcToBase } from "@/lib/format";
import { PAYMENT_SYMBOL } from "@/lib/constants";

export function SealedBidForm({
  reserve,
  available,
  balanceLoading,
  onCommit,
  pending,
}: {
  reserve: bigint;
  available: bigint | null;
  balanceLoading: boolean;
  onCommit: (amount: bigint) => Promise<void>;
  pending: boolean;
}) {
  const [amount, setAmount] = useState(() => usdcInput(reserve));
  const [error, setError] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);

  const amountBase = usdcToBase(amount);

  const submit = () => {
    setError(null);
    if (amountBase <= 0n) {
      setError("Enter a bid above zero.");
      return;
    }
    if (amountBase < reserve) {
      setError(`The reserve is ${formatUsdc(reserve)} ${PAYMENT_SYMBOL}.`);
      return;
    }
    if (available !== null && amountBase > available) {
      setError(
        `You only have ${formatUsdc(available)} ${PAYMENT_SYMBOL} available.`,
      );
      return;
    }
    setConfirm(true);
  };

  return (
    <>
      <div className="space-y-4">
        <div>
          <Field
            label={`Your bid (${PAYMENT_SYMBOL})`}
            htmlFor="bid-amount"
            hint={
              balanceLoading
                ? "Reading your devUSDC balance..."
                : available !== null
                  ? `Available: ${formatUsdc(available)} ${PAYMENT_SYMBOL}. Minimum reserve: ${formatUsdc(reserve)}.`
                  : `Minimum reserve: ${formatUsdc(reserve)} ${PAYMENT_SYMBOL}.`
            }
            error={error ?? undefined}
          >
            <input
              id="bid-amount"
              className="field-input font-mono"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              inputMode="decimal"
              aria-invalid={Boolean(error) || undefined}
              data-testid="bid-amount"
            />
          </Field>
        </div>
        <p className="text-[10px] leading-relaxed text-muted">
          The full bid is escrowed now. The amount stays hidden until the commit
          window closes. If you do not reveal, you can refund after the reveal
          deadline.
        </p>
        <Button
          type="button"
          variant="oxide"
          className="w-full"
          onClick={submit}
          disabled={pending || available === 0n}
          data-testid="commit-bid"
        >
          Seal bid
        </Button>
      </div>

      <ConfirmDialog
        open={confirm}
        onClose={() => setConfirm(false)}
        eyebrow="Sealed bid"
        title="Escrow this bid?"
        body="This transfers the full bid into a program-owned escrow account. The amount is hidden until the commit window closes. A valid reveal is required to win."
        details={[
          { label: "Bid", value: `${formatUsdc(amountBase)} ${PAYMENT_SYMBOL}` },
          { label: "Escrow", value: `${formatUsdc(amountBase)} ${PAYMENT_SYMBOL}` },
          { label: "Reserve", value: `${formatUsdc(reserve)} ${PAYMENT_SYMBOL}` },
        ]}
        confirmLabel="Seal bid"
        variant="oxide"
        pending={pending}
        onConfirm={async () => {
          try {
            await onCommit(amountBase);
            setConfirm(false);
          } catch {
            // The transaction receipt shows the failure.
          }
        }}
      />
    </>
  );
}

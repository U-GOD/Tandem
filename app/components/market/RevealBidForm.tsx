"use client";

import { useEffect, useState } from "react";
import { Buffer } from "buffer";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { ConfirmDialog } from "@/components/ui/Dialog";
import { formatUsdc, usdcToBase } from "@/lib/format";
import { PAYMENT_SYMBOL } from "@/lib/constants";

export function RevealBidForm({
  defaultAmount,
  defaultSalt,
  onReveal,
  pending,
}: {
  defaultAmount: string;
  defaultSalt: string;
  onReveal: (amount: bigint, salt: Uint8Array) => Promise<void>;
  pending: boolean;
}) {
  const [amount, setAmount] = useState(defaultAmount);
  const [salt, setSalt] = useState(defaultSalt);
  const [error, setError] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);

  useEffect(() => {
    if (defaultAmount) setAmount(defaultAmount);
    if (defaultSalt) setSalt(defaultSalt);
  }, [defaultAmount, defaultSalt]);

  const amountBase = usdcToBase(amount);

  const submit = () => {
    setError(null);
    if (amountBase <= 0n) {
      setError("Enter the amount you committed.");
      return;
    }
    if (!/^[0-9a-fA-F]{64}$/.test(salt)) {
      setError("The salt must be 64 hexadecimal characters.");
      return;
    }
    setConfirm(true);
  };

  return (
    <>
      <div className="space-y-4">
        <div>
          <Field
            label={`Committed amount (${PAYMENT_SYMBOL})`}
            htmlFor="reveal-amount"
            hint="This must match the amount in your sealed commitment."
            error={error ?? undefined}
          >
            <input
              id="reveal-amount"
              className="field-input font-mono"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              inputMode="decimal"
              aria-invalid={Boolean(error) || undefined}
              data-testid="reveal-amount"
            />
          </Field>
        </div>
        <Field
          label="Salt"
          htmlFor="reveal-salt"
          hint="Stored locally when you sealed the bid. It is required to reveal."
        >
          <input
            id="reveal-salt"
            className="field-input font-mono text-[10px]"
            value={salt}
            onChange={(event) => setSalt(event.target.value)}
            spellCheck={false}
            data-testid="reveal-salt"
          />
        </Field>
        <Button
          type="button"
          variant="oxide"
          className="w-full"
          onClick={submit}
          disabled={pending}
          data-testid="reveal-bid"
        >
          Reveal bid
        </Button>
      </div>

      <ConfirmDialog
        open={confirm}
        onClose={() => setConfirm(false)}
        eyebrow="Reveal bid"
        title="Reveal this bid?"
        body="The program checks the amount and salt against your sealed commitment. If they do not match, the transaction is rejected and your escrow stays locked until the refund window."
        details={[
          {
            label: "Amount",
            value: `${formatUsdc(amountBase)} ${PAYMENT_SYMBOL}`,
          },
          { label: "Salt", value: `${salt.slice(0, 10)}...${salt.slice(-6)}` },
        ]}
        confirmLabel="Reveal bid"
        variant="oxide"
        pending={pending}
        onConfirm={async () => {
          try {
            await onReveal(amountBase, Uint8Array.from(Buffer.from(salt, "hex")));
            setConfirm(false);
          } catch {
            // The transaction receipt shows the failure.
          }
        }}
      />
    </>
  );
}

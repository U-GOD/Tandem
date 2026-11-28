"use client";

import { useState } from "react";
import { Check, Link2 } from "lucide-react";
import type { Address } from "@solana/kit";
import { useSolana } from "@/app/providers";
import { useTransaction } from "@/app/transaction-provider";
import { useAtaBalance } from "@/lib/hooks/useAtaBalance";
import type { AssetAccount } from "@/lib/solana/accounts";
import type { MemberRow } from "@/lib/types";
import {
  buildActivateAsset,
  buildJoinAsset,
} from "@/lib/solana/instructions";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { ConfirmDialog } from "@/components/ui/Dialog";
import { StatusStamp } from "@/components/ui/StatusStamp";
import {
  formatBps,
  formatUsdc,
} from "@/lib/format";
import { PAYMENT_SYMBOL } from "@/lib/constants";

export function FundingPanel({
  asset,
  assetAddress,
  creatorMember,
  myMember,
  names,
}: {
  asset: AssetAccount;
  assetAddress: Address;
  creatorMember?: MemberRow;
  myMember?: MemberRow;
  names: Record<string, string>;
}) {
  const { address, payerSigner } = useSolana();
  const { run, pending } = useTransaction();
  const balance = useAtaBalance(address);
  const [percent, setPercent] = useState("10");
  const [error, setError] = useState<string | null>(null);
  const [confirmJoin, setConfirmJoin] = useState(false);
  const [confirmActivate, setConfirmActivate] = useState(false);
  const [copied, setCopied] = useState(false);

  if (asset.status !== "Funding") return null;

  const availableShares = creatorMember
    ? Math.max(0, creatorMember.data.shareBps - asset.creatorMinShareBps)
    : 0;
  const requested = Math.round((Number(percent) / 100) * 10_000);
  const sharesBps = Math.max(0, Math.min(availableShares, requested));
  const cost = (asset.assetValue * BigInt(sharesBps)) / 10_000n;
  const isCreator = address === asset.creator;
  const canJoin =
    Boolean(address) &&
    !myMember &&
    !isCreator &&
    sharesBps > 0 &&
    availableShares > 0;
  const canActivate =
    isCreator &&
    asset.memberCount >= 2 &&
    (creatorMember?.data.shareBps ?? 0) >= asset.creatorMinShareBps;

  const activate = async () => {
    if (!address || !creatorMember) return;
    try {
      await run(
        "Activate tandem",
        [
          await buildActivateAsset({
            authority: address,
            asset: assetAddress,
            creatorMember: creatorMember.address,
          }),
        ],
      );
      setConfirmActivate(false);
    } catch {
      // The transaction receipt shows the failure.
    }
  };

  const join = async () => {
    if (!address) return;
    const amount = cost;
    if (amount <= 0n) {
      setError("Choose a share above zero.");
      return;
    }
    if (balance.amount !== null && amount > balance.amount) {
      setError("The wallet does not have enough devUSDC for this share.");
      return;
    }
    setError(null);
    try {
      await run(
        "Buy shares",
        await buildJoinAsset({
          buyer: address,
          asset: assetAddress,
          assetAccount: asset,
          sharesBps,
          payerSigner,
        }),
      );
      setConfirmJoin(false);
    } catch {
      // The transaction receipt shows the failure.
    }
  };

  const copyInvite = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    } catch {
      // Clipboard access can be denied.
    }
  };

  return (
    <section className="border-y border-line">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line py-3">
        <div className="flex items-center gap-2">
          <p className="eyebrow">Funding</p>
          <StatusStamp status={asset.status} compact />
        </div>
        <button
          type="button"
          onClick={copyInvite}
          className="inline-flex items-center gap-1.5 text-[10px] text-muted transition-colors hover:text-ink"
        >
          {copied ? <Check size={11} /> : <Link2 size={11} />}
          {copied ? "Invite copied" : "Copy invite link"}
        </button>
      </div>

      <div className="grid gap-5 py-4 lg:grid-cols-[1fr_320px]">
        <div>
          <p className="text-[12px] leading-relaxed text-ink-2">
            The cap table is open until the steward activates the tandem. New
            co-owners buy shares from the steward in devUSDC. The steward keeps
            at least {formatBps(asset.creatorMinShareBps)}.
          </p>
          <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-2 border-t border-line pt-3 sm:grid-cols-3">
            <div>
              <dt className="eyebrow">Steward retains</dt>
              <dd className="mt-0.5 font-mono text-[12px]">
                {creatorMember
                  ? formatBps(creatorMember.data.shareBps)
                  : "None"}
              </dd>
            </div>
            <div>
              <dt className="eyebrow">Available</dt>
              <dd className="mt-0.5 font-mono text-[12px]">
                {formatBps(availableShares)}
              </dd>
            </div>
            <div>
              <dt className="eyebrow">Price per 1 percent</dt>
              <dd className="mt-0.5 font-mono text-[12px]">
                {formatUsdc(asset.assetValue / 100n)}{" "}
                <span className="text-[9px] text-muted">{PAYMENT_SYMBOL}</span>
              </dd>
            </div>
          </dl>
        </div>

        <div className="border-t border-line pt-4 lg:border-l lg:border-t-0 lg:pl-5 lg:pt-0">
          {isCreator ? (
            <div>
              <p className="text-[11px] leading-relaxed text-muted">
                {asset.memberCount < 2
                  ? "Share the invite link. At least one co-owner must join before activation."
                  : canActivate
                    ? "The tandem has enough owners. Activation closes the primary share sale."
                    : "The steward must keep at least 10 percent before activation."}
              </p>
              <Button
                type="button"
                variant="primary"
                className="mt-3 w-full"
                disabled={!canActivate || pending}
                onClick={() => setConfirmActivate(true)}
              >
                Activate tandem
              </Button>
            </div>
          ) : myMember ? (
            <div>
              <p className="text-[11px] leading-relaxed text-muted">
                You already hold {formatBps(myMember.data.shareBps)} of this
                tandem. The steward will activate it when the group is ready.
              </p>
            </div>
          ) : canJoin ? (
            <div className="space-y-3">
              <Field
                label="Share to buy"
                htmlFor="join-percent"
                hint={
                  balance.isLoading
                    ? "Reading wallet balance..."
                    : balance.amount !== null
                      ? `Available: ${formatUsdc(balance.amount)} ${PAYMENT_SYMBOL}`
                      : `Available shares: ${formatBps(availableShares)}`
                }
                error={error ?? undefined}
              >
                <div className="flex items-baseline gap-2">
                  <input
                    id="join-percent"
                    className="field-input font-mono"
                    value={percent}
                    onChange={(event) => setPercent(event.target.value)}
                    inputMode="decimal"
                  />
                  <span className="text-[11px] text-muted">percent</span>
                </div>
              </Field>
              <div className="flex items-center justify-between border-t border-line pt-2">
                <span className="text-[10px] uppercase tracking-[0.08em] text-muted">
                  Cost
                </span>
                <span className="font-mono text-[12px]">
                  {formatUsdc(cost)} {PAYMENT_SYMBOL}
                </span>
              </div>
              <Button
                type="button"
                variant="oxide"
                className="w-full"
                disabled={pending || sharesBps <= 0}
                onClick={() => setConfirmJoin(true)}
              >
                Buy {formatBps(sharesBps)}
              </Button>
            </div>
          ) : (
            <p className="text-[11px] leading-relaxed text-muted">
              {!address
                ? "Connect a wallet to buy a share."
                : availableShares <= 0
                  ? "The available shares are fully allocated."
                  : "This wallet is not eligible to join."}
            </p>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={confirmJoin}
        onClose={() => setConfirmJoin(false)}
        eyebrow="Buy shares"
        title="Join this tandem?"
        body="This transfers devUSDC to the steward and adds your wallet to the cap table. Activation happens after the group is ready."
        details={[
          { label: "Share", value: formatBps(sharesBps) },
          { label: "Cost", value: `${formatUsdc(cost)} ${PAYMENT_SYMBOL}` },
          { label: "Steward", value: names[asset.creator] ?? asset.creator.slice(0, 6) },
        ]}
        confirmLabel="Buy shares"
        variant="oxide"
        pending={pending}
        onConfirm={join}
      />

      <ConfirmDialog
        open={confirmActivate}
        onClose={() => setConfirmActivate(false)}
        eyebrow="Activate tandem"
        title="Close the funding round?"
        body="Activation closes the primary share sale and opens the exit market. The cap table is fixed until a buyout transfers a share."
        details={[
          {
            label: "Active owners",
            value: String(asset.memberCount),
          },
          {
            label: "Steward share",
            value: creatorMember
              ? formatBps(creatorMember.data.shareBps)
              : "None",
          },
        ]}
        confirmLabel="Activate"
        pending={pending}
        onConfirm={activate}
      />
    </section>
  );
}

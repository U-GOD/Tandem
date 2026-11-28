"use client";

import { useEffect, useState } from "react";
import { Buffer } from "buffer";
import type { Address } from "@solana/kit";
import { useSolana } from "@/app/providers";
import { useTransaction } from "@/app/transaction-provider";
import { useAtaBalance } from "@/lib/hooks/useAtaBalance";
import { useTokenBalance } from "@/lib/hooks/useChain";
import { findBidVaultPda } from "@/lib/solana/program";
import type { AssetAccount, ConfigAccount } from "@/lib/solana/accounts";
import type { BidRow, BuyoutRow, MemberRow } from "@/lib/types";
import {
  buildCancelBuyout,
  buildCommitBid,
  buildExpireBuyout,
  buildRefundBid,
  buildRequestBuyout,
  buildRevealBid,
  buildSettleBuyout,
} from "@/lib/solana/instructions";
import { commitmentHash, randomSalt } from "@/lib/solana/commitment";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/Dialog";
import { Countdown } from "@/components/ui/Countdown";
import { StatusStamp } from "@/components/ui/StatusStamp";
import { BidBook } from "@/components/market/BidBook";
import { OpenExitForm } from "@/components/market/OpenExitForm";
import { SealedBidForm } from "@/components/market/SealedBidForm";
import { RevealBidForm } from "@/components/market/RevealBidForm";
import { formatBps, formatUsdc, shortAddress } from "@/lib/format";
import { PAYMENT_SYMBOL } from "@/lib/constants";

function nameFor(
  names: Record<string, string>,
  address: string | null | undefined,
): string {
  if (!address) return "None";
  return names[address] ?? shortAddress(address, 4);
}

export function ExitMarket({
  asset,
  assetAddress,
  members,
  myMember,
  buyouts,
  bids,
  config,
  names,
}: {
  asset: AssetAccount;
  assetAddress: Address;
  members: MemberRow[];
  myMember?: MemberRow;
  buyouts: BuyoutRow[];
  bids: BidRow[];
  config: ConfigAccount | null;
  names: Record<string, string>;
}) {
  const { address, payerSigner } = useSolana();
  const { run, pending } = useTransaction();
  const balance = useAtaBalance(address);
  const [now, setNow] = useState(() => Math.floor(Date.now() / 1000));
  const [storedAmount, setStoredAmount] = useState("");
  const [storedSalt, setStoredSalt] = useState("");
  const [settleConfirm, setSettleConfirm] = useState(false);
  const [expireConfirm, setExpireConfirm] = useState(false);
  const [cancelConfirm, setCancelConfirm] = useState(false);
  const [refundConfirm, setRefundConfirm] = useState(false);
  const [bidVault, setBidVault] = useState<Address | null>(null);

  useEffect(() => {
    const id = window.setInterval(
      () => setNow(Math.floor(Date.now() / 1000)),
      1000,
    );
    return () => window.clearInterval(id);
  }, []);

  const activeBuyout =
    buyouts.find(
      (buyout) =>
        buyout.data.status === "Committing" ||
        buyout.data.status === "Revealing",
    ) ?? null;
  const latestBuyout = activeBuyout ?? buyouts[0] ?? null;

  const myBid = latestBuyout
    ? bids.find((bid) => bid.data.bidder === address)
    : undefined;
  const winningBid = latestBuyout?.data.highestBidder
    ? bids.find(
        (bid) => bid.data.bidder === latestBuyout.data.highestBidder,
      )
    : undefined;
  const winnerMember = latestBuyout?.data.highestBidder
    ? members.find(
        (member) => member.data.owner === latestBuyout.data.highestBidder,
      )
    : undefined;
  const sellerMember = latestBuyout
    ? members.find((member) => member.data.owner === latestBuyout.data.seller)
    : undefined;

  useEffect(() => {
    let cancelled = false;
    if (!myBid) {
      setBidVault(null);
      return;
    }
    findBidVaultPda(myBid.address)
      .then((next) => {
        if (!cancelled) setBidVault(next);
      })
      .catch(() => {
        if (!cancelled) setBidVault(null);
      });
    return () => {
      cancelled = true;
    };
  }, [myBid?.address]);

  const bidVaultBalance = useTokenBalance(bidVault);

  useEffect(() => {
    if (!activeBuyout || !address) {
      setStoredAmount("");
      setStoredSalt("");
      return;
    }
    const key = `tandem:bid:${activeBuyout.address}:${address}`;
    const raw = window.localStorage.getItem(key);
    if (!raw) {
      setStoredAmount("");
      setStoredSalt("");
      return;
    }
    try {
      const parsed = JSON.parse(raw) as { amount?: string; salt?: string };
      setStoredAmount(parsed.amount ?? "");
      setStoredSalt(parsed.salt ?? "");
    } catch {
      setStoredAmount("");
      setStoredSalt("");
    }
  }, [activeBuyout?.address, address]);

  const commitOpen = activeBuyout
    ? now < Number(activeBuyout.data.commitDeadline)
    : false;
  const revealOpen = activeBuyout
    ? now >= Number(activeBuyout.data.commitDeadline) &&
      now < Number(activeBuyout.data.revealDeadline)
    : false;
  const settleReady = activeBuyout
    ? now >= Number(activeBuyout.data.revealDeadline)
    : false;
  const showAmounts = !activeBuyout || now >= Number(activeBuyout.data.commitDeadline);
  const isSeller = activeBuyout?.data.seller === address;

  const fee =
    latestBuyout && config
      ? (latestBuyout.data.highestAmount * BigInt(config.feeBps)) / 10_000n
      : 0n;
  const sellerProceeds = latestBuyout
    ? latestBuyout.data.highestAmount - fee
    : 0n;

  const canBid =
    Boolean(activeBuyout) &&
    commitOpen &&
    myMember?.data.status === "Active" &&
    !isSeller &&
    !myBid;
  const canReveal = Boolean(myBid) && myBid?.data.status === "Committed" && revealOpen;
  const canSettle =
    Boolean(activeBuyout) &&
    settleReady &&
    Boolean(latestBuyout?.data.highestBidder) &&
    Boolean(winningBid) &&
    Boolean(winnerMember) &&
    Boolean(config);
  const canExpire =
    Boolean(activeBuyout) &&
    settleReady &&
    !latestBuyout?.data.highestBidder;
  const canCancel =
    Boolean(activeBuyout) &&
    commitOpen &&
    isSeller &&
    activeBuyout?.data.bidCount === 0;
  const canRefund =
    Boolean(
      myBid &&
        latestBuyout &&
        (latestBuyout.data.status === "Settled" ||
          latestBuyout.data.status === "Cancelled" ||
          (settleReady && myBid.data.status === "Committed")),
    ) &&
    (myBid?.data.status !== "Won" ||
      bidVaultBalance.isLoading ||
      bidVaultBalance.amount > 0n);

  const openExit = async (
    reserve: bigint,
    commitSeconds: number,
    revealSeconds: number,
  ) => {
    if (!address || !myMember) return;
    const { instruction } = await buildRequestBuyout({
      seller: address,
      asset: assetAddress,
      sellerMember: myMember.address,
      buyoutIndex: asset.buyoutIndex,
      reservePrice: reserve,
      commitSeconds,
      revealSeconds,
    });
    await run("Open exit market", [instruction]);
  };

  const commitBid = async (amount: bigint) => {
    if (!address || !myMember || !activeBuyout) return;
    const salt = randomSalt();
    const commitment = await commitmentHash(
      amount,
      salt,
      address,
      activeBuyout.address,
    );
    const instructions = await buildCommitBid({
      bidder: address,
      asset: assetAddress,
      bidderMember: myMember.address,
      buyout: activeBuyout.address,
      commitment,
      escrowAmount: amount,
      payerSigner,
    });
    window.localStorage.setItem(
      `tandem:bid:${activeBuyout.address}:${address}`,
      JSON.stringify({
        amount: (Number(amount) / 1_000_000).toFixed(2),
        salt: Buffer.from(salt).toString("hex"),
      }),
    );
    await run("Seal bid", instructions);
  };

  const revealBid = async (amount: bigint, salt: Uint8Array) => {
    if (!address || !activeBuyout || !myBid) return;
    const instruction = await buildRevealBid({
      bidder: address,
      asset: assetAddress,
      buyout: activeBuyout.address,
      bid: myBid.address,
      amount,
      salt,
    });
    await run("Reveal bid", [instruction]);
  };

  const settle = async () => {
    if (
      !address ||
      !activeBuyout ||
      !latestBuyout ||
      !config ||
      !winningBid ||
      !winnerMember ||
      !sellerMember
    ) {
      return;
    }
    const instruction = await buildSettleBuyout({
      settler: address,
      config,
      asset: assetAddress,
      buyout: latestBuyout.data,
      buyoutAddress: latestBuyout.address,
      sellerMember: sellerMember.data,
      sellerMemberAddress: sellerMember.address,
      winner: latestBuyout.data.highestBidder!,
      winnerMemberAddress: winnerMember.address,
      winningBid: winningBid.data,
      winningBidAddress: winningBid.address,
    });
    await run("Settle buyout", [instruction]);
  };

  const expire = async () => {
    if (!address || !activeBuyout || !sellerMember) return;
    const instruction = await buildExpireBuyout({
      settler: address,
      asset: assetAddress,
      buyout: activeBuyout.address,
      sellerMember: sellerMember.address,
    });
    await run("Expire exit market", [instruction]);
  };

  const cancel = async () => {
    if (!address || !activeBuyout || !myMember) return;
    const instruction = await buildCancelBuyout({
      seller: address,
      asset: assetAddress,
      sellerMember: myMember.address,
      buyout: activeBuyout.address,
    });
    await run("Cancel exit market", [instruction]);
  };

  const refund = async () => {
    if (!address || !latestBuyout || !myBid) return;
    const instructions = await buildRefundBid({
      bidder: address,
      asset: assetAddress,
      buyout: latestBuyout.address,
      bid: myBid.address,
      payerSigner,
    });
    await run("Refund bid escrow", instructions);
  };

  const dissolved = asset.status === "Dissolved";
  const status = dissolved
    ? "Dissolved"
    : activeBuyout
      ? commitOpen
        ? "Committing"
        : revealOpen
          ? "Revealing"
          : "Reveal closed"
      : (latestBuyout?.data.status ?? "Active");
  const title = dissolved
    ? "Tandem dissolved."
    : !latestBuyout
      ? "No exit open"
      : activeBuyout
        ? commitOpen
          ? "Sealed bids are open."
          : revealOpen
            ? "Reveal your bid."
            : "Ready to settle."
        : latestBuyout.data.status === "Settled"
          ? "Share transferred."
          : "Exit cancelled.";

  const subcopy = dissolved
    ? "The title has left the program vault. Individual exits are closed and the remaining vault is claimable through dissolution."
    : !latestBuyout
      ? "An active owner can set a reserve and open a sealed-bid window."
      : activeBuyout
        ? commitOpen
          ? "The amount stays hidden until the commit window closes."
          : revealOpen
            ? "Bids are public now. The highest revealed bid wins."
            : "The reveal window has closed. Settle the market to move the share."
        : latestBuyout.data.status === "Settled"
          ? "The seller was paid and the cap table updated."
          : "The seller share was unlocked.";

  return (
    <section
      id="exit-market"
      data-testid="exit-market"
      className="border border-line bg-paper-2 lg:sticky lg:top-[72px]"
    >
      <div className="border-b border-line px-4 py-4">
        <div className="flex items-center justify-between gap-2">
          <p className="eyebrow">Exit market</p>
          <StatusStamp status={status} />
        </div>
        <h2 className="mt-1.5 font-display text-[23px] leading-[1.05] tracking-[-0.03em]">
          {title}
        </h2>
        <p className="mt-1.5 text-[11px] leading-relaxed text-muted">{subcopy}</p>
      </div>

      <div className="space-y-4 p-4">
        {latestBuyout ? (
          <>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-3 border-b border-line pb-4">
              <div>
                <dt className="eyebrow">Seller</dt>
                <dd className="mt-0.5 text-[12px] font-medium">
                  {nameFor(names, latestBuyout.data.seller)}
                </dd>
              </div>
              <div>
                <dt className="eyebrow">Reserve</dt>
                <dd className="mt-0.5 font-mono text-[12px]">
                  {formatUsdc(latestBuyout.data.reservePrice)}{" "}
                  <span className="text-[9px] text-muted">{PAYMENT_SYMBOL}</span>
                </dd>
              </div>
              <div>
                <dt className="eyebrow">Share</dt>
                <dd className="mt-0.5 font-mono text-[12px]">
                  {formatBps(latestBuyout.data.sellerShareBps)}
                </dd>
              </div>
              <div>
                <dt className="eyebrow">Bids</dt>
                <dd className="mt-0.5 font-mono text-[12px]">
                  {latestBuyout.data.bidCount}
                </dd>
              </div>
            </dl>

            {activeBuyout ? (
              <div className="flex items-end justify-between gap-3 border-b border-line pb-4">
                {commitOpen ? (
                  <Countdown
                    target={activeBuyout.data.commitDeadline}
                    label="Commit closes in"
                  />
                ) : revealOpen ? (
                  <Countdown
                    target={activeBuyout.data.revealDeadline}
                    label="Reveal closes in"
                  />
                ) : (
                  <div>
                    <p className="eyebrow">Reveal window</p>
                    <p className="mt-1 font-mono text-[18px] leading-none">
                      Closed
                    </p>
                  </div>
                )}
                <div className="text-right">
                  <p className="eyebrow">Highest revealed</p>
                  <p className="mt-1 font-mono text-[18px] leading-none">
                    {showAmounts && latestBuyout.data.highestAmount > 0n
                      ? `${formatUsdc(latestBuyout.data.highestAmount)}`
                      : "Sealed"}
                  </p>
                </div>
              </div>
            ) : null}

            {activeBuyout ? (
              <BidBook
                bids={bids}
                highestBidder={latestBuyout.data.highestBidder}
                showAmounts={showAmounts}
                names={names}
                myAddress={address}
              />
            ) : (
              <div className="border-b border-line pb-4">
                <dl className="space-y-2">
                  <div className="flex items-center justify-between gap-3">
                    <dt className="eyebrow">Winning bid</dt>
                    <dd className="font-mono text-[12px]">
                      {latestBuyout.data.status === "Settled"
                        ? `${formatUsdc(latestBuyout.data.highestAmount)} ${PAYMENT_SYMBOL}`
                        : "None"}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="eyebrow">Winner</dt>
                    <dd className="text-[12px]">
                      {nameFor(names, latestBuyout.data.highestBidder)}
                    </dd>
                  </div>
                  {latestBuyout.data.status === "Settled" ? (
                    <>
                      <div className="flex items-center justify-between gap-3">
                        <dt className="eyebrow">Seller proceeds</dt>
                        <dd className="font-mono text-[12px]">
                          {formatUsdc(sellerProceeds)} {PAYMENT_SYMBOL}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <dt className="eyebrow">Protocol fee</dt>
                        <dd className="font-mono text-[12px]">
                          {formatUsdc(fee)} {PAYMENT_SYMBOL}
                        </dd>
                      </div>
                    </>
                  ) : null}
                </dl>
              </div>
            )}

            {activeBuyout ? (
              <div className="space-y-3 border-b border-line pb-4">
                {isSeller ? (
                  <p className="text-[11px] leading-relaxed text-muted">
                    You are exiting. Your share is locked until the market
                    settles.
                  </p>
                ) : myBid ? (
                  <>
                    {myBid.data.status === "Committed" && commitOpen ? (
                      <div>
                        <p className="text-[12px] font-medium">
                          Your bid is sealed.
                        </p>
                        <p className="mt-1 text-[11px] leading-relaxed text-muted">
                          The amount stays hidden until the commit window
                          closes. Keep the salt stored in this browser.
                        </p>
                      </div>
                    ) : null}
                    {myBid.data.status === "Committed" && revealOpen ? (
                      <RevealBidForm
                        defaultAmount={storedAmount}
                        defaultSalt={storedSalt}
                        onReveal={revealBid}
                        pending={pending}
                      />
                    ) : null}
                    {myBid.data.status === "Committed" && settleReady ? (
                      <p className="text-[11px] leading-relaxed text-seal-ink">
                        The reveal window closed. This bid cannot win. Refund
                        the escrow below.
                      </p>
                    ) : null}
                    {myBid.data.status === "Revealed" ? (
                      <div>
                        <p className="text-[12px] font-medium">
                          Your bid is revealed at{" "}
                          {formatUsdc(myBid.data.revealedAmount)}{" "}
                          {PAYMENT_SYMBOL}.
                        </p>
                        <p className="mt-1 text-[11px] leading-relaxed text-muted">
                          {latestBuyout.data.highestBidder === address
                            ? "You are the highest bidder. Settlement will transfer the seller share to you."
                            : "You were outbid. Your escrow can be refunded after the market settles."}
                        </p>
                      </div>
                    ) : null}
                    {myBid.data.status === "Won" ? (
                      <p className="text-[11px] leading-relaxed text-ink">
                        You won this exit. The share transfer is reflected in
                        the cap table.
                      </p>
                    ) : null}
                  </>
                ) : canBid ? (
                  <SealedBidForm
                    reserve={latestBuyout.data.reservePrice}
                    available={balance.amount}
                    balanceLoading={balance.isLoading}
                    onCommit={commitBid}
                    pending={pending}
                  />
                ) : (
                  <p className="text-[11px] leading-relaxed text-muted">
                    {!myMember
                      ? "Only active members can bid on this exit."
                      : myMember.data.status !== "Active"
                        ? "Your member status does not allow bidding."
                        : commitOpen
                          ? "You are not eligible to bid on this exit."
                          : "The commit window is closed."}
                  </p>
                )}
              </div>
            ) : null}

            {activeBuyout ? (
              <div className="space-y-2">
                {canSettle ? (
                  <Button
                    type="button"
                    variant="seal"
                    className="w-full"
                    onClick={() => setSettleConfirm(true)}
                    disabled={pending}
                    data-testid="settle-buyout"
                  >
                    Settle buyout
                  </Button>
                ) : null}
                {canExpire ? (
                  <Button
                    type="button"
                    variant="secondary"
                    className="w-full"
                    onClick={() => setExpireConfirm(true)}
                    disabled={pending}
                  >
                    Expire market, no valid bid
                  </Button>
                ) : null}
                {canCancel ? (
                  <Button
                    type="button"
                    variant="ghost"
                    className="w-full"
                    onClick={() => setCancelConfirm(true)}
                    disabled={pending}
                  >
                    Cancel exit
                  </Button>
                ) : null}
                {canRefund ? (
                  <Button
                    type="button"
                    variant="secondary"
                    className="w-full"
                    onClick={() => setRefundConfirm(true)}
                    disabled={pending}
                  >
                    {myBid?.data.status === "Won"
                      ? "Refund unused escrow"
                      : "Refund bid escrow"}
                  </Button>
                ) : null}
              </div>
            ) : (
              <>
                {myBid && canRefund ? (
                  <Button
                    type="button"
                    variant="secondary"
                    className="w-full"
                    onClick={() => setRefundConfirm(true)}
                    disabled={pending}
                  >
                    Refund bid escrow
                  </Button>
                ) : null}
                {asset.status === "Active" &&
                myMember?.data.status === "Active" &&
                address ? (
                  <div className="border-t border-line pt-4">
                    <OpenExitForm
                      shareBps={myMember.data.shareBps}
                      statedShareValue={
                        (asset.assetValue * BigInt(myMember.data.shareBps)) /
                        10_000n
                      }
                      onOpen={openExit}
                      pending={pending}
                    />
                  </div>
                ) : null}
              </>
            )}
          </>
        ) : (
          <>
            {dissolved ? (
              <p className="text-[11px] leading-relaxed text-muted">
                No new exit market can open after dissolution.
              </p>
            ) : asset.status === "Funding" ? (
              <p className="text-[11px] leading-relaxed text-muted">
                Activate the tandem after the first co-owners join. The exit
                market opens once the asset is active.
              </p>
            ) : asset.status === "Active" &&
              myMember?.data.status === "Active" &&
              address ? (
              <OpenExitForm
                shareBps={myMember.data.shareBps}
                statedShareValue={
                  (asset.assetValue * BigInt(myMember.data.shareBps)) / 10_000n
                }
                onOpen={openExit}
                pending={pending}
              />
            ) : (
              <p className="text-[11px] leading-relaxed text-muted">
                Only an active owner can open an exit. Connect an owner wallet
                to create the market.
              </p>
            )}
          </>
        )}
      </div>

      <ConfirmDialog
        open={settleConfirm}
        onClose={() => setSettleConfirm(false)}
        eyebrow="Settlement"
        title="Settle this exit?"
        body="This pays the seller, charges the protocol fee, transfers the seller share to the winning bidder, and updates the cap table in one transaction."
        details={[
          {
            label: "Winning bid",
            value: `${formatUsdc(latestBuyout?.data.highestAmount ?? 0n)} ${PAYMENT_SYMBOL}`,
          },
          {
            label: "Winner",
            value: nameFor(names, latestBuyout?.data.highestBidder),
          },
          {
            label: "Seller receives",
            value: `${formatUsdc(sellerProceeds)} ${PAYMENT_SYMBOL}`,
          },
          { label: "Protocol fee", value: `${formatUsdc(fee)} ${PAYMENT_SYMBOL}` },
        ]}
        confirmLabel="Settle buyout"
        variant="seal"
        pending={pending}
        onConfirm={async () => {
          try {
            await settle();
            setSettleConfirm(false);
          } catch {
            // The transaction receipt shows the failure.
          }
        }}
      />

      <ConfirmDialog
        open={expireConfirm}
        onClose={() => setExpireConfirm(false)}
        eyebrow="Expire market"
        title="Expire this exit?"
        body="No valid bid was revealed. The seller share will be unlocked and the market will close."
        confirmLabel="Expire market"
        pending={pending}
        onConfirm={async () => {
          try {
            await expire();
            setExpireConfirm(false);
          } catch {
            // The transaction receipt shows the failure.
          }
        }}
      />

      <ConfirmDialog
        open={cancelConfirm}
        onClose={() => setCancelConfirm(false)}
        eyebrow="Cancel exit"
        title="Cancel this exit?"
        body="No bids have been committed. The seller share will be unlocked and the market will close."
        confirmLabel="Cancel exit"
        pending={pending}
        onConfirm={async () => {
          try {
            await cancel();
            setCancelConfirm(false);
          } catch {
            // The transaction receipt shows the failure.
          }
        }}
      />

      <ConfirmDialog
        open={refundConfirm}
        onClose={() => setRefundConfirm(false)}
        eyebrow="Refund escrow"
        title="Refund this bid?"
        body="This closes the bid account and returns the remaining escrow to your wallet."
        details={[
          {
            label: "Bidder",
            value: nameFor(names, myBid?.data.bidder),
          },
          {
            label: "Status",
            value: myBid?.data.status ?? "None",
          },
        ]}
        confirmLabel="Refund escrow"
        pending={pending}
        onConfirm={async () => {
          try {
            await refund();
            setRefundConfirm(false);
          } catch {
            // The transaction receipt shows the failure.
          }
        }}
      />
    </section>
  );
}

"use client";

import Link from "next/link";
import { ArrowRight, CircleDollarSign, Plus, Users } from "lucide-react";
import { useSolana } from "@/app/providers";
import { useProgramData } from "@/lib/hooks/useProgramData";
import { formatUsdc, shortAddress } from "@/lib/format";
import { PAYMENT_SYMBOL } from "@/lib/constants";
import { AssetCard } from "@/components/asset/AssetCard";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { buttonClasses } from "@/components/ui/Button";
import type { AssetAccount, MemberAccount } from "@/lib/solana/accounts";

function Stat({
  label,
  value,
  detail,
}: {
  label: string;
  value: string;
  detail: string;
}) {
  return (
    <div className="border-l border-line pl-4 first:border-l-0 first:pl-0">
      <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted">
        {label}
      </p>
      <p className="mt-1 font-display text-[26px] leading-none tracking-[-0.04em]">
        {value}
      </p>
      <p className="mt-1 font-mono text-[9px] text-muted">{detail}</p>
    </div>
  );
}

export default function DashboardPage() {
  const { address, demoAvailable, mode } = useSolana();
  const { accounts, isLoading, error } = useProgramData();

  const assets = accounts.filter(
    (account): account is Extract<(typeof accounts)[number], { kind: "Asset" }> =>
      account.kind === "Asset",
  );
  const members = accounts.filter(
    (account): account is Extract<(typeof accounts)[number], { kind: "Member" }> =>
      account.kind === "Member",
  );
  const buyouts = accounts.filter(
    (account): account is Extract<(typeof accounts)[number], { kind: "Buyout" }> =>
      account.kind === "Buyout",
  );

  const memberFor = (
    assetAddress: string,
    _asset: AssetAccount,
  ): MemberAccount | undefined =>
    address
      ? members.find(
          (member) =>
            member.data.asset === assetAddress &&
            member.data.owner === address,
        )?.data
      : undefined;

  const myAssets = address
    ? assets.filter((asset) =>
        members.some(
          (member) =>
            member.data.asset === asset.address &&
            member.data.owner === address &&
            member.data.shareBps > 0,
        ),
      )
    : [];

  const activeBuyouts = buyouts.filter(
    (buyout) =>
      buyout.data.status === "Committing" ||
      buyout.data.status === "Revealing",
  );

  const totalValue = assets.reduce(
    (sum, asset) => sum + asset.data.assetValue,
    0n,
  );

  return (
    <div className="space-y-9">
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <p className="eyebrow">Overview</p>
          <h1 className="mt-2 font-display text-[clamp(2.2rem,4vw,3.4rem)] leading-[0.98] tracking-[-0.04em]">
            Your tandems.
          </h1>
          <p className="mt-2 max-w-[480px] text-[13px] leading-relaxed text-muted">
            Co-owned assets, live on devnet. Open one to see the cap table,
            maintenance fund, and exit market.
          </p>
        </div>
        <Link href="/app/create" className={buttonClasses("primary", "md")}>
          <Plus size={14} /> Start a tandem
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-5 rounded-md border border-line bg-paper-2 p-5 sm:grid-cols-4">
        <Stat
          label="Tandems"
          value={String(assets.length)}
          detail="On this program"
        />
        <Stat
          label="Your positions"
          value={address ? String(myAssets.length) : "—"}
          detail={address ? "Assets with a share" : "Connect a wallet"}
        />
        <Stat
          label="Open exits"
          value={String(activeBuyouts.length)}
          detail="Committing or revealing"
        />
        <Stat
          label="Stated value"
          value={`${formatUsdc(totalValue, 6, 0)}`}
          detail={PAYMENT_SYMBOL}
        />
      </div>

      {!address ? (
        <div className="flex flex-col justify-between gap-3 rounded-md border border-line bg-sand-2 px-4 py-3 sm:flex-row sm:items-center">
          <p className="text-[12px] text-ink-2">
            Connect a wallet to see your share, or use the devnet demo
            identities to walk through a buyout.
          </p>
          <div className="flex items-center gap-2">
            {demoAvailable ? (
              <span className="font-mono text-[9px] uppercase tracking-[0.1em] text-muted">
                Demo ready
              </span>
            ) : null}
            <span className="font-mono text-[9px] uppercase tracking-[0.1em] text-terracotta">
              {mode === "demo" ? "Demo mode" : "Wallet mode"}
            </span>
          </div>
        </div>
      ) : null}

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((index) => (
            <div
              key={index}
              className="h-[320px] animate-pulse rounded-md border border-line bg-paper-2"
            />
          ))}
        </div>
      ) : error ? (
        <div className="rounded-md border border-terracotta/30 bg-terracotta/[0.04] p-5">
          <p className="text-[13px] font-medium text-terracotta">
            Could not read the program accounts.
          </p>
          <p className="mt-1 text-[12px] text-muted">
            Check the devnet RPC and reload. The error is shown in the browser
            console.
          </p>
        </div>
      ) : assets.length === 0 ? (
        <div className="rounded-md border border-line bg-paper-2 px-6 py-14 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-line bg-paper">
            <Users size={18} strokeWidth={1.4} className="text-olive" />
          </div>
          <h2 className="mt-5 font-display text-[28px] tracking-[-0.03em]">
            No tandems yet.
          </h2>
          <p className="mx-auto mt-2 max-w-[380px] text-[13px] leading-relaxed text-muted">
            Create the first co-owned asset on this program. You start with
            100% of the cap table and sell shares to the people you trust.
          </p>
          <Link
            href="/app/create"
            className={buttonClasses("primary", "md", "mt-6")}
          >
            Start a tandem <ArrowRight size={14} />
          </Link>
        </div>
      ) : (
        <>
          {myAssets.length > 0 ? (
            <section>
              <div className="mb-4 flex items-end justify-between">
                <div>
                  <p className="eyebrow">Your positions</p>
                  <h2 className="mt-1 font-display text-[24px] tracking-[-0.03em]">
                    Where you own a piece
                  </h2>
                </div>
                <span className="font-mono text-[10px] text-muted">
                  {myAssets.length} asset{myAssets.length === 1 ? "" : "s"}
                </span>
              </div>
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {myAssets.map((asset) => {
                  const member = memberFor(asset.address, asset.data);
                  const hasBuyout = activeBuyouts.some(
                    (buyout) => buyout.data.asset === asset.address,
                  );
                  return (
                    <AssetCard
                      key={asset.address}
                      asset={asset.data}
                      address={asset.address}
                      members={members
                        .filter(
                          (member) => member.data.asset === asset.address,
                        )
                        .map((member) => member.data)}
                      yourShareBps={member?.shareBps}
                      buyoutActive={hasBuyout}
                    />
                  );
                })}
              </div>
            </section>
          ) : null}

          {activeBuyouts.length > 0 ? (
            <section>
              <div className="mb-4 flex items-end justify-between">
                <div>
                  <p className="eyebrow">Open exits</p>
                  <h2 className="mt-1 font-display text-[24px] tracking-[-0.03em]">
                    Buyouts in progress
                  </h2>
                </div>
                <span className="font-mono text-[10px] text-muted">
                  sealed bids
                </span>
              </div>
              <div className="overflow-hidden rounded-md border border-line bg-paper-2">
                {activeBuyouts.map((buyout) => {
                  const asset = assets.find(
                    (item) => item.address === buyout.data.asset,
                  );
                  return (
                    <Link
                      key={buyout.address}
                      href={`/app/asset/${buyout.data.asset}`}
                      className="flex flex-col gap-2 border-b border-line px-4 py-3 last:border-b-0 hover:bg-sand-2/50 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex items-center gap-3">
                        <StatusBadge status={buyout.data.status} />
                        <div>
                          <p className="text-[13px] font-medium">
                            {asset?.data.name ?? "Tandem asset"}
                          </p>
                          <p className="font-mono text-[10px] text-muted">
                            seller {shortAddress(buyout.data.seller, 4)} ·
                            reserve {formatUsdc(buyout.data.reservePrice)}{" "}
                            {PAYMENT_SYMBOL}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 font-mono text-[10px] text-muted">
                        <CircleDollarSign size={12} />
                        {buyout.data.bidCount} bid
                        {buyout.data.bidCount === 1 ? "" : "s"}
                        <ArrowRight size={12} />
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>
          ) : null}

          <section>
            <div className="mb-4 flex items-end justify-between">
              <div>
                <p className="eyebrow">Protocol</p>
                <h2 className="mt-1 font-display text-[24px] tracking-[-0.03em]">
                  All tandems
                </h2>
              </div>
              <span className="font-mono text-[10px] text-muted">
                real devnet state
              </span>
            </div>
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {assets.map((asset) => {
                const member = memberFor(asset.address, asset.data);
                const hasBuyout = activeBuyouts.some(
                  (buyout) => buyout.data.asset === asset.address,
                );
                return (
                  <AssetCard
                    key={asset.address}
                    asset={asset.data}
                    address={asset.address}
                    members={members
                      .filter((member) => member.data.asset === asset.address)
                      .map((member) => member.data)}
                    yourShareBps={member?.shareBps}
                    buyoutActive={hasBuyout}
                  />
                );
              })}
            </div>
          </section>
        </>
      )}
    </div>
  );
}

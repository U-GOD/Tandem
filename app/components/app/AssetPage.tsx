"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, ArrowLeft } from "lucide-react";
import type { Address } from "@solana/kit";
import { useSolana } from "@/app/providers";
import { useProgramData } from "@/lib/hooks/useProgramData";
import { useTokenBalance } from "@/lib/hooks/useChain";
import type {
  BuyoutAccount,
  DissolutionAccount,
  ExpenseAccount,
  BidAccount,
  MemberAccount,
} from "@/lib/solana/accounts";
import type {
  BidRow,
  BuyoutRow,
  DissolutionRow,
  ExpenseRow,
  MemberRow,
} from "@/lib/types";
import { AssetHeader } from "@/components/asset/AssetHeader";
import { CapTable } from "@/components/asset/CapTable";
import { MaintenanceLedger } from "@/components/asset/MaintenanceLedger";
import { DissolutionPanel } from "@/components/asset/DissolutionPanel";
import { DeedBlock } from "@/components/asset/DeedBlock";
import { AssetRecord } from "@/components/asset/AssetRecord";
import { FundingPanel } from "@/components/asset/FundingPanel";
import { ExitMarket } from "@/components/market/ExitMarket";
import { buildRegistryRecords } from "@/lib/records";

export function AssetPage({ assetAddress }: { assetAddress: string }) {
  const { address: wallet, demoIdentities } = useSolana();
  const { accounts, isLoading, error, mutate } = useProgramData();
  const [created, setCreated] = useState(false);

  useEffect(() => {
    setCreated(
      new URLSearchParams(window.location.search).get("created") === "1",
    );
  }, []);

  const assetEntry = accounts.find(
    (account) => account.kind === "Asset" && account.address === assetAddress,
  );
  const asset = assetEntry?.kind === "Asset" ? assetEntry.data : null;

  const members: MemberRow[] = accounts
    .filter(
      (account) => account.kind === "Member" && account.data.asset === assetAddress,
    )
    .map((account) => ({
      address: account.address,
      data: account.data as MemberAccount,
    }));

  const buyouts: BuyoutRow[] = accounts
    .filter(
      (account) => account.kind === "Buyout" && account.data.asset === assetAddress,
    )
    .map((account) => ({
      address: account.address,
      data: account.data as BuyoutAccount,
    }))
    .sort((a, b) => b.data.index - a.data.index);

  const expenses: ExpenseRow[] = accounts
    .filter(
      (account) => account.kind === "Expense" && account.data.asset === assetAddress,
    )
    .map((account) => ({
      address: account.address,
      data: account.data as ExpenseAccount,
    }))
    .sort((a, b) => Number(b.data.createdAt - a.data.createdAt));

  const dissolutionEntry = accounts.find(
    (account) =>
      account.kind === "Dissolution" && account.data.asset === assetAddress,
  );
  const dissolution: DissolutionRow | null =
    dissolutionEntry?.kind === "Dissolution"
      ? {
          address: dissolutionEntry.address,
          data: dissolutionEntry.data as DissolutionAccount,
        }
      : null;

  const configEntry = accounts.find((account) => account.kind === "Config");
  const config = configEntry?.kind === "Config" ? configEntry.data : null;

  const activeBuyout = buyouts.find(
    (buyout) =>
      buyout.data.status === "Committing" || buyout.data.status === "Revealing",
  );
  const latestBuyout = activeBuyout ?? buyouts[0] ?? null;

  const bids: BidRow[] = latestBuyout
    ? accounts
        .filter(
          (account) =>
            account.kind === "Bid" &&
            account.data.buyout === latestBuyout.address,
        )
        .map((account) => ({
          address: account.address,
          data: account.data as BidAccount,
        }))
    : [];

  const myMember = wallet
    ? members.find((member) => member.data.owner === wallet)
    : undefined;
  const creatorMember = asset
    ? members.find((member) => member.data.owner === asset.creator)
    : undefined;

  const vault = useTokenBalance(asset?.usdcVault ?? null);

  const names: Record<string, string> = {};
  for (const identity of demoIdentities) {
    names[identity.address] = identity.name;
  }

  const records = asset
    ? buildRegistryRecords(accounts, names, assetAddress)
    : [];

  if (isLoading) {
    return (
      <div className="py-10">
        <p className="text-[12px] text-muted">Reading asset record...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="py-10">
        <p className="text-[13px] text-seal-ink">
          The asset record could not be read from the RPC.
        </p>
        <button
          type="button"
          onClick={() => mutate()}
          className="mt-2 text-[12px] underline decoration-line-strong underline-offset-3 hover:decoration-ink"
        >
          Try again
        </button>
      </div>
    );
  }

  if (!asset) {
    return (
      <div className="py-10">
        <p className="font-display text-[28px] tracking-[-0.03em]">
          Asset not found.
        </p>
        <p className="mt-2 max-w-[420px] text-[12px] leading-relaxed text-muted">
          This tandem may not exist on the configured program, or the address
          is incorrect.
        </p>
        <Link
          href="/app"
          className="mt-4 inline-flex items-center gap-1.5 text-[12px] underline decoration-line-strong underline-offset-3 hover:decoration-ink"
        >
          <ArrowLeft size={12} /> Back to registry
        </Link>
      </div>
    );
  }

  return (
    <div>
      {created ? (
        <div className="mb-4 flex items-center gap-2 border-b border-line pb-2">
          <Check size={13} className="text-ink" />
          <p className="text-[11px] text-ink">
            Tandem registered. Copy the invite link and send it to the first
            co-owner.
          </p>
        </div>
      ) : null}

      <AssetHeader
        asset={asset}
        assetAddress={assetAddress as Address}
        members={members}
        myMember={myMember}
        vaultAmount={vault.amount}
      />

      {asset.status === "Funding" ? (
        <FundingPanel
          asset={asset}
          assetAddress={assetAddress as Address}
          creatorMember={creatorMember}
          myMember={myMember}
          names={names}
        />
      ) : null}

      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="order-2 space-y-8 lg:order-1">
          <CapTable
            asset={asset}
            members={members}
            myAddress={wallet}
            names={names}
          />
          <MaintenanceLedger
            asset={asset}
            assetAddress={assetAddress as Address}
            vaultAmount={vault.amount}
            expenses={expenses}
            myMember={myMember}
            names={names}
          />
          <DissolutionPanel
            asset={asset}
            assetAddress={assetAddress as Address}
            dissolution={dissolution}
            members={members}
            myMember={myMember}
            vaultAmount={vault.amount}
            names={names}
          />
          <DeedBlock asset={asset} assetAddress={assetAddress as Address} />
          <AssetRecord entries={records} />
        </div>
        <div className="order-1 lg:order-2">
          <ExitMarket
            asset={asset}
            assetAddress={assetAddress as Address}
            members={members}
            myMember={myMember}
            buyouts={buyouts}
            bids={bids}
            config={config}
            names={names}
          />
        </div>
      </div>
    </div>
  );
}

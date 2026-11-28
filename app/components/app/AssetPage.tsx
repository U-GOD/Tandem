"use client";

import { useEffect, useState } from "react";
import { Buffer } from "buffer";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  CircleDollarSign,
  Copy,
  ExternalLink,
  Gavel,
  KeyRound,
  Lock,
  Plus,
  RefreshCw,
  ShieldCheck,
  Timer,
  Users,
  Wallet,
} from "lucide-react";
import type { Address, Instruction } from "@solana/kit";
import { address } from "@solana/kit";
import { useSolana } from "@/app/providers";
import { useProgramData } from "@/lib/hooks/useProgramData";
import { useNow, useSignatures, useTokenBalance } from "@/lib/hooks/useChain";
import { useTx } from "@/lib/hooks/useTx";
import { TxToast } from "@/components/ui/TxToast";
import { Button, buttonClasses } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { ShareRing } from "@/components/asset/ShareRing";
import type {
  AssetAccount,
  BidAccount,
  BuyoutAccount,
  ExpenseAccount,
  MemberAccount,
} from "@/lib/solana/accounts";
import {
  buildActivateAsset,
  buildApproveExpense,
  buildCancelBuyout,
  buildCommitBid,
  buildDepositFunds,
  buildExpireBuyout,
  buildJoinAsset,
  buildProposeExpense,
  buildRefundBid,
  buildRequestBuyout,
  buildRevealBid,
  buildSettleBuyout,
} from "@/lib/solana/instructions";
import { commitmentHash, randomSalt } from "@/lib/solana/commitment";
import {
  countdown,
  formatBps,
  formatDate,
  formatDateTime,
  formatUsdc,
  shortAddress,
  usdcToBase,
} from "@/lib/format";
import {
  CLUSTER,
  explorerAddress,
  explorerTx,
  PAYMENT_SYMBOL,
  PROGRAM_ID,
} from "@/lib/constants";

const COLORS = ["#b85438", "#65705a", "#171512", "#c7a17a", "#87917a"];

type MemberRow = { address: Address; data: MemberAccount };

function CopyButton({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          window.setTimeout(() => setCopied(false), 1400);
        } catch {
          // Clipboard access can be denied; the address remains selectable.
        }
      }}
      className="inline-flex h-6 w-6 items-center justify-center rounded-sm text-muted hover:bg-sand-2 hover:text-ink"
      aria-label="Copy"
    >
      {copied ? <Check size={12} /> : <Copy size={12} />}
    </button>
  );
}

function DataRow({
  label,
  value,
  mono = true,
  copy,
}: {
  label: string;
  value: string;
  mono?: boolean;
  copy?: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-line py-2.5 last:border-b-0">
      <span className="font-mono text-[9px] uppercase tracking-[0.1em] text-muted">
        {label}
      </span>
      <span
        className={`flex min-w-0 items-center gap-1 text-right ${
          mono ? "font-mono text-[11px]" : "text-[12px]"
        }`}
      >
        <span className="truncate">{value}</span>
        {copy ? <CopyButton value={value} /> : null}
      </span>
    </div>
  );
}

function TabButton({
  active,
  onClick,
  children,
  testId,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
  testId?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      data-testid={testId}
      className={`border-b-2 px-1 pb-2.5 pt-1 text-[12px] font-medium transition-colors ${
        active
          ? "border-ink text-ink"
          : "border-transparent text-muted hover:text-ink"
      }`}
    >
      {children}
    </button>
  );
}

function EmptyPanel({
  icon: Icon,
  title,
  body,
  children,
}: {
  icon: typeof Users;
  title: string;
  body: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="rounded-md border border-line bg-paper-2 px-5 py-10 text-center">
      <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full border border-line bg-paper">
        <Icon size={16} strokeWidth={1.5} className="text-olive" />
      </div>
      <h3 className="mt-4 font-display text-[22px] tracking-[-0.03em]">
        {title}
      </h3>
      <p className="mx-auto mt-1.5 max-w-[360px] text-[12px] leading-relaxed text-muted">
        {body}
      </p>
      {children ? <div className="mt-5">{children}</div> : null}
    </div>
  );
}

export function AssetPage({ assetAddress }: { assetAddress: string }) {
  const [created, setCreated] = useState(false);
  useEffect(() => {
    setCreated(new URLSearchParams(window.location.search).get("created") === "1");
  }, []);
  const { address: wallet, demoIdentities, payerSigner } = useSolana();
  const { accounts, isLoading, error } = useProgramData();
  const tx = useTx();
  const [txLabel, setTxLabel] = useState("Transaction");
  const [tab, setTab] = useState<"overview" | "ledger" | "expenses" | "exit">(
    "overview",
  );
  const now = useNow();

  const assetEntry = accounts.find(
    (item) => item.kind === "Asset" && item.address === assetAddress,
  );
  const asset: AssetAccount | null =
    assetEntry?.kind === "Asset" ? assetEntry.data : null;

  const members: MemberRow[] = accounts
    .filter(
      (item) => item.kind === "Member" && item.data.asset === assetAddress,
    )
    .map((item) => ({ address: item.address, data: item.data as MemberAccount }));

  const buyouts = accounts
    .filter(
      (item) => item.kind === "Buyout" && item.data.asset === assetAddress,
    )
    .map((item) => ({ address: item.address, data: item.data as BuyoutAccount }))
    .sort((a, b) => b.data.index - a.data.index);

  const activeBuyout = buyouts.find(
    (buyout) =>
      buyout.data.status === "Committing" ||
      buyout.data.status === "Revealing",
  );
  const latestBuyout = activeBuyout ?? buyouts[0] ?? null;

  const expenses: Array<{ address: Address; data: ExpenseAccount }> = accounts
    .filter(
      (item) => item.kind === "Expense" && item.data.asset === assetAddress,
    )
    .map((item) => ({ address: item.address, data: item.data as ExpenseAccount }))
    .sort((a, b) => Number(b.data.createdAt - a.data.createdAt));

  const bids: Array<{ address: Address; data: BidAccount }> = latestBuyout
    ? accounts
        .filter(
          (item) =>
            item.kind === "Bid" &&
            item.data.buyout === latestBuyout.address,
        )
        .map((item) => ({ address: item.address, data: item.data as BidAccount }))
    : [];

  const configEntry = accounts.find((item) => item.kind === "Config");
  const config = configEntry?.kind === "Config" ? configEntry.data : null;

  const myMember = wallet
    ? members.find((member) => member.data.owner === wallet)
    : undefined;
  const creatorMember = asset
    ? members.find((member) => member.data.owner === asset.creator)
    : undefined;
  const myBid = wallet
    ? bids.find((bid) => bid.data.bidder === wallet)
    : undefined;
  const winningBid =
    latestBuyout?.data.highestBidder != null
      ? bids.find(
          (bid) => bid.data.bidder === latestBuyout.data.highestBidder,
        )
      : undefined;
  const winnerMember =
    latestBuyout?.data.highestBidder != null
      ? members.find(
          (member) => member.data.owner === latestBuyout.data.highestBidder,
        )
      : undefined;
  const vault = useTokenBalance(asset?.usdcVault ?? null);
  const signatures = useSignatures(address(assetAddress));

  const [joinPercent, setJoinPercent] = useState("10");
  const [depositAmount, setDepositAmount] = useState("50");
  const [expenseAmount, setExpenseAmount] = useState("25");
  const [expensePayee, setExpensePayee] = useState("");
  const [expenseCategory, setExpenseCategory] = useState("repair");
  const [expenseReceipt, setExpenseReceipt] = useState("");
  const [reservePrice, setReservePrice] = useState("1100");
  const [commitSeconds, setCommitSeconds] = useState("60");
  const [revealSeconds, setRevealSeconds] = useState("60");
  const [bidAmount, setBidAmount] = useState("1200");
  const [revealAmount, setRevealAmount] = useState("");
  const [revealSalt, setRevealSalt] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!latestBuyout || !wallet) return;
    const stored = localStorage.getItem(
      `tandem:bid:${latestBuyout.address}:${wallet}`,
    );
    if (stored) {
      try {
        const parsed = JSON.parse(stored) as { amount: string; salt: string };
        setRevealAmount(parsed.amount);
        setRevealSalt(parsed.salt);
      } catch {
        // Ignore malformed local storage.
      }
    }
  }, [latestBuyout, wallet]);

  const displayName = (owner: Address) => {
    const demo = demoIdentities.find((identity) => identity.address === owner);
    return demo?.name ?? shortAddress(owner, 4);
  };

  const memberSlices = members
    .filter((member) => member.data.shareBps > 0)
    .map((member, index) => ({
      label: displayName(member.data.owner),
      shareBps: member.data.shareBps,
      color: COLORS[index % COLORS.length],
    }));

  const availableShares =
    asset && creatorMember
      ? Math.max(
          0,
          creatorMember.data.shareBps - asset.creatorMinShareBps,
        )
      : 0;

  const joinBps = Math.max(
    0,
    Math.min(
      availableShares,
      Math.round((Number(joinPercent) / 100) * 10_000) || 0,
    ),
  );
  const joinCost = asset
    ? (asset.assetValue * BigInt(joinBps)) / 10_000n
    : 0n;

  const run = async (label: string, build: () => Promise<Instruction[]>) => {
    setTxLabel(label);
    setBusy(true);
    try {
      const instructions = await build();
      await tx.run(instructions);
    } catch {
      // TxToast displays the failure.
    } finally {
      setBusy(false);
    }
  };

  const copyInvite = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
    } catch {
      // Ignore clipboard denial.
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-5">
        <div className="h-6 w-32 animate-pulse rounded bg-sand" />
        <div className="h-[320px] animate-pulse rounded-md border border-line bg-paper-2" />
        <div className="h-[220px] animate-pulse rounded-md border border-line bg-paper-2" />
      </div>
    );
  }

  if (error || !asset) {
    return (
      <div className="rounded-md border border-line bg-paper-2 px-6 py-14 text-center">
        <h1 className="font-display text-[28px] tracking-[-0.03em]">
          Tandem not found.
        </h1>
        <p className="mx-auto mt-2 max-w-[380px] text-[13px] leading-relaxed text-muted">
          The asset may not exist on this program, or the RPC is unavailable.
          Check the address and reload.
        </p>
        <Link href="/app" className={buttonClasses("secondary", "md", "mt-5")}>
          <ArrowLeft size={14} /> Back to overview
        </Link>
      </div>
    );
  }

  const phase = !latestBuyout
    ? "—"
    : latestBuyout.data.status === "Settled"
      ? "Settled"
      : latestBuyout.data.status === "Cancelled"
        ? "Cancelled"
        : now < Number(latestBuyout.data.commitDeadline)
          ? "Committing"
          : now < Number(latestBuyout.data.revealDeadline)
            ? "Revealing"
            : "Ready to settle";

  const canActivate =
    asset.status === "Funding" &&
    wallet === asset.creator &&
    asset.memberCount >= 2 &&
    (creatorMember?.data.shareBps ?? 0) >= asset.creatorMinShareBps;

  const canJoin =
    asset.status === "Funding" &&
    Boolean(wallet) &&
    !myMember &&
    availableShares > 0 &&
    wallet !== asset.creator;

  const canRequestExit =
    asset.status === "Active" &&
    myMember?.data.status === "Active" &&
    Boolean(wallet);

  const canSettle =
    latestBuyout?.data.status !== "Settled" &&
    latestBuyout?.data.status !== "Cancelled" &&
    now >= Number(latestBuyout?.data.revealDeadline ?? 0) &&
    Boolean(latestBuyout?.data.highestBidder) &&
    Boolean(winningBid) &&
    Boolean(winnerMember) &&
    Boolean(latestBuyout) &&
    Boolean(config);

  const canExpire =
    latestBuyout &&
    (latestBuyout.data.status === "Committing" ||
      latestBuyout.data.status === "Revealing") &&
    now >= Number(latestBuyout.data.revealDeadline) &&
    !latestBuyout.data.highestBidder;

  const revealReady =
    latestBuyout &&
    now >= Number(latestBuyout.data.commitDeadline) &&
    now < Number(latestBuyout.data.revealDeadline) &&
    (latestBuyout.data.status === "Committing" ||
      latestBuyout.data.status === "Revealing");

  const showBidAmount =
    latestBuyout &&
    (now >= Number(latestBuyout.data.commitDeadline) ||
      latestBuyout.data.status === "Settled");

  return (
    <div className="space-y-6">
      {created ? (
        <div className="flex items-center gap-2 rounded-md border border-olive/30 bg-olive/[0.06] px-4 py-2.5">
          <Check size={14} className="text-olive" />
          <p className="text-[12px] text-olive">
            Tandem created. Copy the page link and send it to your co-owners.
          </p>
        </div>
      ) : null}

      <div className="flex items-center justify-between gap-3">
        <Link
          href="/app"
          className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-muted hover:text-ink"
        >
          <ArrowLeft size={12} /> Overview
        </Link>
        <div className="flex items-center gap-2">
          <StatusBadge status={asset.status} />
          {latestBuyout &&
          (latestBuyout.data.status === "Committing" ||
            latestBuyout.data.status === "Revealing") ? (
            <StatusBadge status={phase} />
          ) : null}
          <span className="hidden font-mono text-[9px] uppercase tracking-[0.1em] text-muted sm:inline">
            {CLUSTER}
          </span>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="overflow-hidden rounded-md border border-line bg-paper-2">
          <div className="relative h-[300px] bg-sand sm:h-[380px]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={asset.imageUrl || "/photo-1523987355523-c7b5b0dd90a7.jpg"}
              alt={asset.name}
              className="h-full w-full object-cover"
            />
            <div className="absolute left-4 top-4 flex items-center gap-2">
              <StatusBadge status={asset.status} tone="image" />
            </div>
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/65 via-black/20 to-transparent p-5 pt-20 text-white">
              <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-white/65">
                {asset.category} · created {formatDate(asset.createdAt)}
              </p>
              <h1
                className="mt-1 font-display text-[clamp(1.8rem,3.5vw,2.8rem)] leading-[1.02] tracking-[-0.04em]"
                data-testid="asset-name"
              >
                {asset.name}
              </h1>
            </div>
          </div>
          <div className="p-5">
            <p className="max-w-[560px] text-[13px] leading-relaxed text-ink-2">
              {asset.description}
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={copyInvite}
                className={buttonClasses("secondary", "sm")}
              >
                <Copy size={12} /> Copy invite link
              </button>
              <a
                href={explorerAddress(assetAddress)}
                target="_blank"
                rel="noreferrer"
                className={buttonClasses("ghost", "sm")}
              >
                Explorer <ArrowUpRight size={12} />
              </a>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-md border border-line bg-paper-2 p-5">
            <div className="flex items-center justify-between">
              <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted">
                Ownership
              </p>
              <span className="font-mono text-[9px] uppercase tracking-[0.1em] text-muted">
                {asset.memberCount} owners
              </span>
            </div>
            <div className="mt-4 flex items-center justify-between gap-4">
              <ShareRing
                members={memberSlices}
                size={150}
                stroke={12}
                centerValue="100%"
                centerLabel="cap table"
              />
              <div className="text-right">
                <p className="font-mono text-[9px] uppercase tracking-[0.1em] text-muted">
                  Stated value
                </p>
                <p className="mt-1 font-mono text-[22px] leading-none">
                  {formatUsdc(asset.assetValue)}
                </p>
                <p className="mt-1 font-mono text-[9px] uppercase tracking-[0.1em] text-muted">
                  {PAYMENT_SYMBOL}
                </p>
                <div className="mt-4 border-t border-line pt-3">
                  <p className="font-mono text-[9px] uppercase tracking-[0.1em] text-muted">
                    Your share
                  </p>
                  <p className="mt-0.5 font-mono text-[15px]">
                    {myMember ? formatBps(myMember.data.shareBps) : "—"}
                  </p>
                </div>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2 border-t border-line pt-4">
              <div>
                <p className="font-mono text-[9px] uppercase tracking-[0.1em] text-muted">
                  Maintenance vault
                </p>
                <p className="mt-0.5 font-mono text-[13px]">
                  {formatUsdc(vault.amount)} {PAYMENT_SYMBOL}
                </p>
              </div>
              <div>
                <p className="font-mono text-[9px] uppercase tracking-[0.1em] text-muted">
                  Share capital
                </p>
                <p className="mt-0.5 font-mono text-[13px]">
                  {myMember ? formatUsdc(myMember.data.contributed) : "—"}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-md border border-line bg-paper-2 p-5">
            <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted">
              Actions
            </p>
            <div className="mt-3 flex flex-col gap-2">
              {canActivate ? (
                <Button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    run("Activate tandem", async () => [
                      await buildActivateAsset({
                        authority: wallet!,
                        asset: address(assetAddress),
                        creatorMember: creatorMember!.address,
                      }),
                    ])
                  }
                >
                  <ShieldCheck size={14} /> Activate tandem
                </Button>
              ) : null}
              {canJoin ? (
                <div className="rounded-sm border border-line bg-paper p-3">
                  <p className="text-[12px] font-medium">Buy a share</p>
                  <div className="mt-2 flex items-center gap-2">
                    <input
                      value={joinPercent}
                      onChange={(event) => setJoinPercent(event.target.value)}
                      inputMode="decimal"
                      className="h-9 w-20 rounded-sm border border-line-strong bg-paper-2 px-2 font-mono text-[12px] outline-none focus:border-ink"
                    />
                    <span className="text-[12px] text-muted">% of asset</span>
                    <span className="ml-auto font-mono text-[12px]">
                      {formatUsdc(joinCost)} {PAYMENT_SYMBOL}
                    </span>
                  </div>
                  <Button
                    type="button"
                    className="mt-3 w-full"
                    size="sm"
                    disabled={busy || joinBps <= 0}
                    onClick={() =>
                      run("Buy shares", async () =>
                        buildJoinAsset({
                          buyer: wallet!,
                          asset: address(assetAddress),
                          assetAccount: asset,
                          sharesBps: joinBps,
                          payerSigner,
                        }),
                      )
                    }
                  >
                    Buy {formatBps(joinBps)} <ArrowRight size={13} />
                  </Button>
                  <p className="mt-2 font-mono text-[9px] leading-relaxed text-muted">
                    You need devUSDC in your wallet. The program transfers it
                    to the creator and updates the cap table.
                  </p>
                </div>
              ) : null}
              {canRequestExit ? (
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setTab("exit")}
                >
                  <Gavel size={14} /> Request exit
                </Button>
              ) : null}
              {!wallet ? (
                <p className="text-[12px] leading-relaxed text-muted">
                  Connect a wallet to buy shares, approve expenses, or request
                  an exit.
                </p>
              ) : null}
              {asset.status === "Funding" && asset.memberCount < 2 ? (
                <p className="text-[12px] leading-relaxed text-muted">
                  Waiting for a second owner. Copy the invite link above and
                  send it to your co-owner.
                </p>
              ) : null}
            </div>
          </div>
        </div>
      </div>

      <div className="flex gap-6 overflow-x-auto border-b border-line">
        {(
          [
            ["overview", "Overview"],
            ["ledger", "Ledger"],
            ["expenses", "Expenses"],
            ["exit", "Exit"],
          ] as const
        ).map(([key, label]) => (
          <TabButton
            key={key}
            active={tab === key}
            onClick={() => setTab(key)}
            testId={`tab-${key}`}
          >
            {label}
            {key === "exit" && activeBuyout ? (
              <span className="ml-2 inline-block h-1.5 w-1.5 rounded-full bg-terracotta align-middle" />
            ) : null}
          </TabButton>
        ))}
      </div>

      {tab === "overview" ? (
        <div className="grid gap-6 lg:grid-cols-2">
          <section className="rounded-md border border-line bg-paper-2 p-5">
            <div className="flex items-center justify-between">
              <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted">
                Cap table
              </p>
              <Users size={14} className="text-muted" />
            </div>
            <div className="mt-3 divide-y divide-line">
              {members.map((member) => (
                <div
                  key={member.address}
                  className="flex items-center justify-between gap-3 py-3"
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{
                        backgroundColor:
                          COLORS[
                            members.indexOf(member) % COLORS.length
                          ],
                      }}
                    />
                    <div>
                      <p className="text-[12px] font-medium">
                        {displayName(member.data.owner)}
                        {member.data.owner === wallet ? (
                          <span className="ml-2 rounded-full bg-sand-2 px-1.5 py-0.5 font-mono text-[8px] uppercase tracking-[0.08em] text-muted">
                            you
                          </span>
                        ) : null}
                      </p>
                      <p className="font-mono text-[9px] text-muted">
                        {shortAddress(member.data.owner, 5)}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-mono text-[12px]">
                      {formatBps(member.data.shareBps)}
                    </p>
                    <StatusBadge
                      status={member.data.status}
                      className="mt-1"
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-md border border-line bg-paper-2 p-5">
            <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted">
              The asset
            </p>
            <div className="mt-2">
              <DataRow label="Asset PDA" value={assetAddress} copy />
              <DataRow label="Title mint" value={asset.titleMint} copy />
              <DataRow
                label="Payment mint"
                value={asset.paymentMint}
                copy
              />
              <DataRow label="USDC vault" value={asset.usdcVault} copy />
              <DataRow
                label="Document hash"
                value={Buffer.from(asset.documentHash).toString("hex")}
                copy
              />
              <DataRow label="Program" value={PROGRAM_ID} copy />
              <DataRow
                label="Created"
                value={formatDateTime(asset.createdAt)}
              />
            </div>
          </section>

          <section className="rounded-md border border-line bg-paper-2 p-5 lg:col-span-2">
            <div className="flex items-start gap-3">
              <KeyRound size={16} className="mt-0.5 text-olive" />
              <div>
                <p className="text-[13px] font-medium">
                  The title is held by the program.
                </p>
                <p className="mt-1 max-w-[760px] text-[12px] leading-relaxed text-muted">
                  The title NFT lives in a token account owned by the Asset PDA.
                  The creator can update metadata, but no single owner can move
                  the title, drain the maintenance vault, or settle a buyout
                  outside the program rules. The program is upgradeable on
                  devnet and has not been audited.
                </p>
              </div>
            </div>
          </section>
        </div>
      ) : null}

      {tab === "ledger" ? (
        <section className="overflow-hidden rounded-md border border-line bg-paper-2">
          <div className="flex items-center justify-between border-b border-line px-5 py-3">
            <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted">
              On-chain activity
            </p>
            <span className="font-mono text-[9px] text-muted">
              latest 20 signatures
            </span>
          </div>
          {signatures.isLoading ? (
            <div className="space-y-2 p-5">
              {[0, 1, 2].map((index) => (
                <div
                  key={index}
                  className="h-8 animate-pulse rounded bg-sand"
                />
              ))}
            </div>
          ) : signatures.signatures.length === 0 ? (
            <div className="px-5 py-10 text-center text-[12px] text-muted">
              No activity yet. Share the invite link to start the cap table.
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
                    <span>slot {signature.slot.toString()}</span>
                    <ExternalLink size={11} />
                  </div>
                </a>
              ))}
            </div>
          )}
        </section>
      ) : null}

      {tab === "expenses" ? (
        <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <section className="rounded-md border border-line bg-paper-2 p-5">
            <div className="flex items-center justify-between">
              <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted">
                Maintenance expenses
              </p>
              <span className="font-mono text-[10px] text-muted">
                vault {formatUsdc(vault.amount)} {PAYMENT_SYMBOL}
              </span>
            </div>
            {expenses.length === 0 ? (
              <div className="mt-6 rounded-sm border border-dashed border-line-strong px-4 py-8 text-center text-[12px] text-muted">
                No expenses yet. The vault is for repairs, insurance, storage,
                and other shared costs.
              </div>
            ) : (
              <div className="mt-3 divide-y divide-line">
                {expenses.map((expense) => {
                  const approved =
                    wallet &&
                    expense.data.approvals.includes(wallet) &&
                    expense.data.status === "Pending";
                  return (
                    <div key={expense.address} className="py-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="text-[13px] font-medium capitalize">
                              {expense.data.category}
                            </p>
                            <StatusBadge status={expense.data.status} />
                          </div>
                          <p className="mt-1 text-[11px] text-muted">
                            {formatUsdc(expense.data.amount)} {PAYMENT_SYMBOL} to{" "}
                            {shortAddress(expense.data.payee, 4)}
                          </p>
                          <p className="mt-1 font-mono text-[9px] text-muted">
                            approval weight{" "}
                            {formatBps(expense.data.approvalWeightBps)} ·{" "}
                            {expense.data.approvals.length} approval
                            {expense.data.approvals.length === 1 ? "" : "s"}
                          </p>
                        </div>
                        {expense.data.status === "Pending" &&
                        myMember?.data.status === "Active" &&
                        !approved ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="secondary"
                            disabled={busy}
                            onClick={() =>
                              run("Approve expense", async () =>
                                buildApproveExpense({
                                  approver: wallet!,
                                  asset: address(assetAddress),
                                  approverMember: myMember.address,
                                  expense: expense.address,
                                  payee: expense.data.payee,
                                  payerSigner,
                                }),
                              )
                            }
                          >
                            Approve
                          </Button>
                        ) : null}
                      </div>
                      <p className="mt-2 truncate font-mono text-[9px] text-muted">
                        receipt{" "}
                        {Buffer.from(expense.data.receiptHash)
                          .toString("hex")
                          .slice(0, 24)}
                        …
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <div className="space-y-4">
            <section className="rounded-md border border-line bg-paper-2 p-5">
              <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted">
                Add to the vault
              </p>
              <p className="mt-2 text-[12px] leading-relaxed text-muted">
                Anyone with an active share can deposit devUSDC for shared
                costs. The program holds it in the Asset PDA vault.
              </p>
              <div className="mt-3 flex items-center gap-2">
                <input
                  value={depositAmount}
                  onChange={(event) => setDepositAmount(event.target.value)}
                  inputMode="decimal"
                  className="h-9 w-28 rounded-sm border border-line-strong bg-paper px-2 font-mono text-[12px] outline-none focus:border-ink"
                />
                <span className="font-mono text-[11px] text-muted">
                  {PAYMENT_SYMBOL}
                </span>
                <Button
                  type="button"
                  size="sm"
                  className="ml-auto"
                  disabled={busy || !myMember || myMember.data.status !== "Active"}
                  onClick={() =>
                    run("Deposit funds", async () =>
                      buildDepositFunds({
                        owner: wallet!,
                        asset: address(assetAddress),
                        member: myMember!.address,
                        amount: usdcToBase(depositAmount),
                        payerSigner,
                      }),
                    )
                  }
                >
                  <Plus size={13} /> Deposit
                </Button>
              </div>
            </section>

            <section className="rounded-md border border-line bg-paper-2 p-5">
              <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted">
                Propose an expense
              </p>
              <div className="mt-3 space-y-2">
                <div className="flex gap-2">
                  <input
                    value={expenseAmount}
                    onChange={(event) => setExpenseAmount(event.target.value)}
                    inputMode="decimal"
                    placeholder="Amount"
                    className="h-9 w-24 rounded-sm border border-line-strong bg-paper px-2 font-mono text-[12px] outline-none focus:border-ink"
                  />
                  <select
                    value={expenseCategory}
                    onChange={(event) => setExpenseCategory(event.target.value)}
                    className="h-9 flex-1 appearance-none rounded-sm border border-line-strong bg-paper px-2 text-[12px] outline-none focus:border-ink"
                  >
                    <option value="repair">repair</option>
                    <option value="insurance">insurance</option>
                    <option value="storage">storage</option>
                    <option value="other">other</option>
                  </select>
                </div>
                <input
                  value={expensePayee}
                  onChange={(event) => setExpensePayee(event.target.value)}
                  placeholder="Payee wallet address"
                  className="h-9 w-full rounded-sm border border-line-strong bg-paper px-2 font-mono text-[11px] outline-none focus:border-ink"
                />
                <input
                  value={expenseReceipt}
                  onChange={(event) => setExpenseReceipt(event.target.value)}
                  placeholder="Receipt reference (hashed on-chain)"
                  className="h-9 w-full rounded-sm border border-line-strong bg-paper px-2 text-[11px] outline-none focus:border-ink"
                />
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  className="w-full"
                  disabled={
                    busy ||
                    !myMember ||
                    myMember.data.status !== "Active" ||
                    !expensePayee
                  }
                  onClick={() =>
                    run("Propose expense", async () => {
                      const digest = await crypto.subtle.digest(
                        "SHA-256",
                        new TextEncoder().encode(
                          expenseReceipt || `${expenseCategory}:${expenseAmount}`,
                        ),
                      );
                      return [
                        await buildProposeExpense({
                          proposer: wallet!,
                          asset: address(assetAddress),
                          assetAccount: asset,
                          proposerMember: myMember!.address,
                          amount: usdcToBase(expenseAmount),
                          payee: address(expensePayee),
                          category: expenseCategory,
                          receiptHash: Array.from(new Uint8Array(digest)),
                        }),
                      ];
                    })
                  }
                >
                  Propose
                </Button>
              </div>
            </section>
          </div>
        </div>
      ) : null}

      {tab === "exit" ? (
        <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <section className="rounded-md border border-line bg-paper-2 p-5">
            {!latestBuyout ? (
              <EmptyPanel
                icon={Gavel}
                title="No exit market yet."
                body="Any active owner can request a buyout. The program locks the share, opens a sealed-bid window, and settles to the highest revealed bid."
              >
                {canRequestExit ? (
                  <div className="mx-auto max-w-[320px] text-left">
                    <label className="block">
                      <span className="mb-1 block font-mono text-[9px] uppercase tracking-[0.1em] text-muted">
                        Reserve price ({PAYMENT_SYMBOL})
                      </span>
                      <input
                        value={reservePrice}
                        onChange={(event) => setReservePrice(event.target.value)}
                        inputMode="decimal"
                        data-testid="reserve-price"
                        className="h-9 w-full rounded-sm border border-line-strong bg-paper px-2 font-mono text-[12px] outline-none focus:border-ink"
                      />
                    </label>
                    <div className="mt-2 grid grid-cols-2 gap-2">
                      <label className="block">
                        <span className="mb-1 block font-mono text-[9px] uppercase tracking-[0.1em] text-muted">
                          Commit window (s)
                        </span>
                        <input
                          value={commitSeconds}
                          onChange={(event) =>
                            setCommitSeconds(event.target.value)
                          }
                          inputMode="numeric"
                          data-testid="commit-seconds"
                          className="h-9 w-full rounded-sm border border-line-strong bg-paper px-2 font-mono text-[12px] outline-none focus:border-ink"
                        />
                      </label>
                      <label className="block">
                        <span className="mb-1 block font-mono text-[9px] uppercase tracking-[0.1em] text-muted">
                          Reveal window (s)
                        </span>
                        <input
                          value={revealSeconds}
                          onChange={(event) =>
                            setRevealSeconds(event.target.value)
                          }
                          inputMode="numeric"
                          data-testid="reveal-seconds"
                          className="h-9 w-full rounded-sm border border-line-strong bg-paper px-2 font-mono text-[12px] outline-none focus:border-ink"
                        />
                      </label>
                    </div>
                    <Button
                      type="button"
                      className="mt-3 w-full"
                      disabled={busy}
                      data-testid="request-exit"
                      onClick={() =>
                        run("Request exit", async () => {
                          const { instruction } = await buildRequestBuyout({
                            seller: wallet!,
                            asset: address(assetAddress),
                            sellerMember: myMember!.address,
                            buyoutIndex: asset.buyoutIndex,
                            reservePrice: usdcToBase(reservePrice),
                            commitSeconds: Number(commitSeconds),
                            revealSeconds: Number(revealSeconds),
                          });
                          return [instruction];
                        })
                      }
                    >
                      <Gavel size={14} /> Open sealed-bid exit
                    </Button>
                  </div>
                ) : (
                  <p className="text-[12px] text-muted">
                    {myMember
                      ? "Your share must be active to request an exit."
                      : "Only an owner can request an exit."}
                  </p>
                )}
              </EmptyPanel>
            ) : (
              <div>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted">
                      Exit #{latestBuyout.data.index.toString()}
                    </p>
                    <h2 className="mt-1 font-display text-[28px] tracking-[-0.03em]">
                      {latestBuyout.data.status === "Settled"
                        ? "Share transferred."
                        : latestBuyout.data.status === "Cancelled"
                          ? "Exit cancelled."
                          : phase === "Committing"
                            ? "Sealed bids are open."
                            : phase === "Revealing"
                              ? "Bids are being revealed."
                              : "Ready to settle."}
                    </h2>
                  </div>
                  <StatusBadge status={latestBuyout.data.status} />
                </div>

                <div className="mt-4 grid gap-3 rounded-sm border border-line bg-paper p-4 sm:grid-cols-3">
                  <div>
                    <p className="font-mono text-[9px] uppercase tracking-[0.1em] text-muted">
                      Seller
                    </p>
                    <p className="mt-1 font-mono text-[12px]">
                      {displayName(latestBuyout.data.seller)}
                    </p>
                  </div>
                  <div>
                    <p className="font-mono text-[9px] uppercase tracking-[0.1em] text-muted">
                      Reserve
                    </p>
                    <p className="mt-1 font-mono text-[12px]">
                      {formatUsdc(latestBuyout.data.reservePrice)}{" "}
                      {PAYMENT_SYMBOL}
                    </p>
                  </div>
                  <div>
                    <p className="font-mono text-[9px] uppercase tracking-[0.1em] text-muted">
                      Share
                    </p>
                    <p className="mt-1 font-mono text-[12px]">
                      {formatBps(latestBuyout.data.sellerShareBps)}
                    </p>
                  </div>
                </div>

                {latestBuyout.data.status === "Committing" ||
                latestBuyout.data.status === "Revealing" ? (
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <div className="rounded-sm border border-line bg-paper p-3">
                      <p className="font-mono text-[9px] uppercase tracking-[0.1em] text-muted">
                        {now < Number(latestBuyout.data.commitDeadline)
                          ? "Commit closes in"
                          : "Reveal closes in"}
                      </p>
                      <p className="mt-1 font-mono text-[20px]">
                        {now < Number(latestBuyout.data.commitDeadline)
                          ? countdown(Number(latestBuyout.data.commitDeadline))
                          : countdown(Number(latestBuyout.data.revealDeadline))}
                      </p>
                    </div>
                    <div className="rounded-sm border border-line bg-paper p-3">
                      <p className="font-mono text-[9px] uppercase tracking-[0.1em] text-muted">
                        Highest revealed
                      </p>
                      <p className="mt-1 font-mono text-[20px]">
                        {showBidAmount && latestBuyout.data.highestAmount > 0n
                          ? `${formatUsdc(latestBuyout.data.highestAmount)} ${PAYMENT_SYMBOL}`
                          : "Sealed"}
                      </p>
                    </div>
                  </div>
                ) : null}

                {latestBuyout.data.status === "Settled" ? (
                  <div className="mt-3 rounded-sm border border-olive/30 bg-olive/[0.06] p-4">
                    <p className="text-[12px] font-medium text-olive">
                      Settled at{" "}
                      {formatUsdc(latestBuyout.data.highestAmount)}{" "}
                      {PAYMENT_SYMBOL}
                    </p>
                    <p className="mt-1 text-[11px] leading-relaxed text-ink-2">
                      Winner{" "}
                      {latestBuyout.data.highestBidder
                        ? displayName(latestBuyout.data.highestBidder)
                        : "—"}{" "}
                      received {formatBps(latestBuyout.data.sellerShareBps)}.
                      Seller proceeds are net of the 1% protocol fee.
                    </p>
                  </div>
                ) : null}

                <div className="mt-5 border-t border-line pt-4">
                  {latestBuyout.data.status === "Committing" ||
                  latestBuyout.data.status === "Revealing" ? (
                    <div className="space-y-3">
                      {now < Number(latestBuyout.data.commitDeadline) &&
                      myMember?.data.status === "Active" &&
                      wallet !== latestBuyout.data.seller &&
                      !myBid ? (
                        <div className="rounded-sm border border-line bg-paper p-3">
                          <p className="text-[12px] font-medium">
                            Place a sealed bid
                          </p>
                          <p className="mt-1 text-[11px] leading-relaxed text-muted">
                            Your amount stays hidden until the commit window
                            closes. The full bid is escrowed in the program.
                          </p>
                          <div className="mt-2 flex items-center gap-2">
                            <input
                              value={bidAmount}
                              onChange={(event) => setBidAmount(event.target.value)}
                              inputMode="decimal"
                              data-testid="bid-amount"
                              className="h-9 w-28 rounded-sm border border-line-strong bg-paper-2 px-2 font-mono text-[12px] outline-none focus:border-ink"
                            />
                            <span className="font-mono text-[10px] text-muted">
                              {PAYMENT_SYMBOL}
                            </span>
                            <Button
                              type="button"
                              size="sm"
                              className="ml-auto"
                              disabled={busy}
                              data-testid="commit-bid"
                              onClick={() =>
                                run("Commit sealed bid", async () => {
                                  const amount = usdcToBase(bidAmount);
                                  const salt = randomSalt();
                                  const commitment = await commitmentHash(
                                    amount,
                                    salt,
                                    wallet!,
                                    latestBuyout.address,
                                  );
                                  const instructions = await buildCommitBid({
                                    bidder: wallet!,
                                    asset: address(assetAddress),
                                    bidderMember: myMember!.address,
                                    buyout: latestBuyout.address,
                                    commitment,
                                    escrowAmount: amount,
                                    payerSigner,
                                  });
                                  localStorage.setItem(
                                    `tandem:bid:${latestBuyout.address}:${wallet}`,
                                    JSON.stringify({
                                      amount: bidAmount,
                                      salt: Buffer.from(salt).toString("hex"),
                                    }),
                                  );
                                  return instructions;
                                })
                              }
                            >
                              <Lock size={13} /> Commit
                            </Button>
                          </div>
                        </div>
                      ) : null}

                      {myBid && myBid.data.status === "Committed" ? (
                        <div className="rounded-sm border border-line bg-paper p-3">
                          <div className="flex items-center gap-2">
                            <Lock size={13} className="text-olive" />
                            <p className="text-[12px] font-medium">
                              Your sealed bid is committed.
                            </p>
                          </div>
                          <p className="mt-1 text-[11px] leading-relaxed text-muted">
                            {revealReady
                              ? "The commit window has closed. Reveal your amount and salt below."
                              : "Wait for the commit window to close, then reveal."}
                          </p>
                          {revealReady ? (
                            <div className="mt-2 space-y-2">
                              <div className="flex gap-2">
                                <input
                                  value={revealAmount}
                                  onChange={(event) =>
                                    setRevealAmount(event.target.value)
                                  }
                                  placeholder="Amount"
                                  inputMode="decimal"
                                  data-testid="reveal-amount"
                                  className="h-9 w-28 rounded-sm border border-line-strong bg-paper-2 px-2 font-mono text-[12px] outline-none focus:border-ink"
                                />
                                <input
                                  value={revealSalt}
                                  onChange={(event) =>
                                    setRevealSalt(event.target.value)
                                  }
                                  placeholder="Salt (hex)"
                                  data-testid="reveal-salt"
                                  className="h-9 flex-1 rounded-sm border border-line-strong bg-paper-2 px-2 font-mono text-[10px] outline-none focus:border-ink"
                                />
                              </div>
                              <Button
                                type="button"
                                size="sm"
                                className="w-full"
                                disabled={busy || !revealSalt}
                                data-testid="reveal-bid"
                                onClick={() =>
                                  run("Reveal bid", async () => [
                                    await buildRevealBid({
                                      bidder: wallet!,
                                      asset: address(assetAddress),
                                      buyout: latestBuyout.address,
                                      bid: myBid.address,
                                      amount: usdcToBase(revealAmount),
                                      salt: Uint8Array.from(
                                        Buffer.from(revealSalt, "hex"),
                                      ),
                                    }),
                                  ])
                                }
                              >
                                Reveal bid
                              </Button>
                            </div>
                          ) : now >= Number(latestBuyout.data.revealDeadline) ? (
                            <p className="mt-2 font-mono text-[10px] text-terracotta">
                              Reveal window closed. The bid cannot be revealed;
                              the escrow can be refunded after settlement.
                            </p>
                          ) : null}
                        </div>
                      ) : null}

                      {myBid && myBid.data.status === "Revealed" ? (
                        <p className="rounded-sm border border-olive/30 bg-olive/[0.06] px-3 py-2 font-mono text-[10px] text-olive">
                          Your bid is revealed. Wait for settlement.
                        </p>
                      ) : null}

                      {canSettle ? (
                        <Button
                          type="button"
                          className="w-full"
                          disabled={busy}
                          data-testid="settle-buyout"
                          onClick={() =>
                            run("Settle buyout", async () => {
                              const winner = latestBuyout.data.highestBidder!;
                              const winnerMemberRow = winnerMember!;
                              const winningBidRow = winningBid!;
                              return [
                                await buildSettleBuyout({
                                  settler: wallet!,
                                  config: config!,
                                  asset: address(assetAddress),
                                  buyout: latestBuyout.data,
                                  buyoutAddress: latestBuyout.address,
                                  sellerMember: members.find(
                                    (member) =>
                                      member.data.owner ===
                                      latestBuyout.data.seller,
                                  )!.data,
                                  sellerMemberAddress: members.find(
                                    (member) =>
                                      member.data.owner ===
                                      latestBuyout.data.seller,
                                  )!.address,
                                  winner,
                                  winnerMemberAddress: winnerMemberRow.address,
                                  winningBid: winningBidRow.data,
                                  winningBidAddress: winningBidRow.address,
                                }),
                              ];
                            })
                          }
                        >
                          <Gavel size={14} /> Settle buyout
                        </Button>
                      ) : null}

                      {canExpire ? (
                        <Button
                          type="button"
                          variant="secondary"
                          className="w-full"
                          disabled={busy}
                          onClick={() =>
                            run("Expire buyout", async () => [
                              await buildExpireBuyout({
                                settler: wallet!,
                                asset: address(assetAddress),
                                buyout: latestBuyout.address,
                                sellerMember: members.find(
                                  (member) =>
                                    member.data.owner ===
                                    latestBuyout.data.seller,
                                )!.address,
                              }),
                            ])
                          }
                        >
                          No valid bids · expire buyout
                        </Button>
                      ) : null}

                      {latestBuyout.data.status === "Committing" &&
                      latestBuyout.data.bidCount === 0 &&
                      wallet === latestBuyout.data.seller ? (
                        <Button
                          type="button"
                          variant="danger"
                          className="w-full"
                          disabled={busy}
                          onClick={() =>
                            run("Cancel buyout", async () => [
                              await buildCancelBuyout({
                                seller: wallet!,
                                asset: address(assetAddress),
                                sellerMember: myMember!.address,
                                buyout: latestBuyout.address,
                              }),
                            ])
                          }
                        >
                          Cancel exit
                        </Button>
                      ) : null}
                    </div>
                  ) : null}

                  {(latestBuyout.data.status === "Settled" ||
                    latestBuyout.data.status === "Cancelled" ||
                    (latestBuyout.data.status === "Revealing" &&
                      now >= Number(latestBuyout.data.revealDeadline))) &&
                  myBid &&
                  (myBid.data.status === "Revealed" ||
                    myBid.data.status === "Committed" ||
                    myBid.data.status === "Won") ? (
                    <Button
                      type="button"
                      variant="secondary"
                      className="mt-3 w-full"
                      disabled={busy}
                      onClick={() =>
                        run("Refund bid", async () =>
                          buildRefundBid({
                            bidder: wallet!,
                            asset: address(assetAddress),
                            buyout: latestBuyout.address,
                            bid: myBid.address,
                            payerSigner,
                          }),
                        )
                      }
                    >
                      <RefreshCw size={13} /> Refund{" "}
                      {myBid.data.status === "Won" ? "unused escrow" : "bid"}
                    </Button>
                  ) : null}
                </div>
              </div>
            )}
          </section>

          <section className="rounded-md border border-line bg-paper-2 p-5">
            <div className="flex items-center justify-between">
              <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted">
                Bid book
              </p>
              <span className="font-mono text-[9px] text-muted">
                {bids.length} commitment{bids.length === 1 ? "" : "s"}
              </span>
            </div>
            {bids.length === 0 ? (
              <p className="mt-6 text-center text-[12px] text-muted">
                No bids yet. The first sealed bid starts the market.
              </p>
            ) : (
              <div className="mt-3 divide-y divide-line">
                {bids.map((bid) => (
                  <div
                    key={bid.address}
                    className="flex items-center justify-between gap-3 py-3"
                  >
                    <div>
                      <p className="text-[12px] font-medium">
                        {displayName(bid.data.bidder)}
                        {bid.data.bidder === wallet ? (
                          <span className="ml-2 rounded-full bg-sand-2 px-1.5 py-0.5 font-mono text-[8px] uppercase tracking-[0.08em] text-muted">
                            you
                          </span>
                        ) : null}
                      </p>
                      <p className="font-mono text-[9px] text-muted">
                        {shortAddress(bid.data.bidder, 5)}
                      </p>
                    </div>
                    <div className="text-right">
                      <StatusBadge status={bid.data.status} />
                      <p className="mt-1 font-mono text-[10px] text-muted">
                        {showBidAmount && bid.data.revealedAmount > 0n
                          ? `${formatUsdc(bid.data.revealedAmount)} ${PAYMENT_SYMBOL}`
                          : "sealed"}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
            {latestBuyout ? (
              <div className="mt-4 border-t border-line pt-3">
                <p className="font-mono text-[9px] leading-relaxed text-muted">
                  Commit deadline{" "}
                  {formatDateTime(latestBuyout.data.commitDeadline)}
                  <br />
                  Reveal deadline{" "}
                  {formatDateTime(latestBuyout.data.revealDeadline)}
                </p>
              </div>
            ) : null}
          </section>
        </div>
      ) : null}

      <TxToast state={tx} onClose={tx.reset} label={txLabel} />
    </div>
  );
}

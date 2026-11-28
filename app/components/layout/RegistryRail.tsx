"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, ArrowUpRight, Plus } from "lucide-react";
import clsx from "clsx";
import { useProgramData } from "@/lib/hooks/useProgramData";
import { useSolana } from "@/app/providers";
import { StatusStamp } from "@/components/ui/StatusStamp";
import { formatBps, shortAddress } from "@/lib/format";
import { PROGRAM_ID } from "@/lib/constants";

export function RegistryRail({
  onNavigate,
  className,
}: {
  onNavigate?: () => void;
  className?: string;
}) {
  const pathname = usePathname();
  const { address } = useSolana();
  const { accounts, isLoading, error, mutate } = useProgramData();

  const assets = accounts
    .filter((account) => account.kind === "Asset")
    .sort((a, b) => Number(b.data.createdAt - a.data.createdAt));
  const members = accounts.filter((account) => account.kind === "Member");
  const buyouts = accounts.filter((account) => account.kind === "Buyout");

  const yourShare = (assetAddress: string) => {
    if (!address) return null;
    const member = members.find(
      (item) =>
        item.data.asset === assetAddress &&
        item.data.owner === address &&
        item.data.shareBps > 0,
    );
    return member?.data.shareBps ?? null;
  };

  const hasOpenExit = (assetAddress: string) =>
    buyouts.some(
      (item) =>
        item.data.asset === assetAddress &&
        (item.data.status === "Committing" || item.data.status === "Revealing"),
    );

  return (
    <div className={clsx("flex h-full flex-col bg-paper-2", className)}>
      <div className="border-b border-line px-4 py-4">
        <div className="flex items-center justify-between">
          <p className="eyebrow">Registry</p>
          <div className="flex items-center gap-2">
            <span className="font-mono text-[10px] text-muted">
              {assets.length}
            </span>
            <Link
              href="/app/create"
              onClick={onNavigate}
              aria-label="New tandem"
              className="flex h-5 w-5 items-center justify-center rounded-xs text-muted transition-colors hover:bg-paper hover:text-ink"
            >
              <Plus size={11} />
            </Link>
          </div>
        </div>
        <p className="mt-1 text-[12px] text-muted">
          Shared assets and their exits.
        </p>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto py-1">
        {isLoading ? (
          <div className="px-4 py-6">
            <p className="text-[11px] text-muted">Reading registry...</p>
            <span className="mt-2 block h-px w-full animate-pulse bg-line-strong" />
          </div>
        ) : error ? (
          <div className="px-4 py-6">
            <p className="text-[11px] text-oxide-ink">Registry unavailable.</p>
            <button
              type="button"
              onClick={() => mutate()}
              className="mt-2 text-[11px] text-ink underline decoration-line-strong underline-offset-3 hover:decoration-ink"
            >
              Try again
            </button>
          </div>
        ) : assets.length === 0 ? (
          <div className="px-4 py-6">
            <p className="text-[11px] text-muted">
              No tandems yet. Register the first shared asset.
            </p>
          </div>
        ) : (
          assets.map((asset) => {
            const selected = pathname === `/app/asset/${asset.address}`;
            const share = yourShare(asset.address);
            const openExit = hasOpenExit(asset.address);
            return (
              <Link
                key={asset.address}
                href={`/app/asset/${asset.address}`}
                onClick={onNavigate}
                className={clsx(
                  "group block border-l-2 px-4 py-3 transition-colors",
                  selected
                    ? "border-ink bg-paper"
                    : "border-transparent hover:border-line-strong hover:bg-paper/60",
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-[12px] font-medium leading-snug text-ink">
                      {asset.data.name}
                    </p>
                    <p className="mt-0.5 truncate font-mono text-[9px] uppercase tracking-[0.06em] text-muted">
                      {asset.data.category} · {shortAddress(asset.address, 4)}
                    </p>
                  </div>
                  <StatusStamp status={asset.data.status} compact />
                </div>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] text-muted">
                    {share !== null
                      ? `Your share ${formatBps(share)}`
                      : `${asset.data.memberCount} owners`}
                  </span>
                  {openExit ? (
                    <span className="inline-flex items-center gap-1 font-mono text-[9px] uppercase tracking-[0.06em] text-oxide-ink">
                      <span className="h-1 w-1 rounded-full bg-oxide" />
                      Exit
                    </span>
                  ) : (
                    <ArrowUpRight
                      size={11}
                      className="text-line-strong transition-colors group-hover:text-ink"
                    />
                  )}
                </div>
              </Link>
            );
          })
        )}
      </div>

      <div className="border-t border-line px-4 py-3">
        <Link
          href="/app/activity"
          onClick={onNavigate}
          className="flex items-center gap-2 text-[11px] text-ink-2 transition-colors hover:text-ink"
        >
          <Activity size={12} /> Registry activity
        </Link>
        <a
          href={`https://explorer.solana.com/address/${PROGRAM_ID}?cluster=devnet`}
          target="_blank"
          rel="noreferrer"
          className="mt-2 flex items-center gap-2 font-mono text-[9px] text-muted transition-colors hover:text-ink"
        >
          Program {shortAddress(PROGRAM_ID, 4)}
          <ArrowUpRight size={10} />
        </a>
        <p className="mt-3 text-[9px] leading-relaxed text-muted">
          Devnet prototype. Not audited. No real funds.
        </p>
      </div>
    </div>
  );
}

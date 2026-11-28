import Link from "next/link";
import { ArrowUpRight, Users } from "lucide-react";
import type { Address } from "@solana/kit";
import type { AssetAccount, MemberAccount } from "@/lib/solana/accounts";
import { formatBps, formatUsdc, shortAddress } from "@/lib/format";
import { PAYMENT_SYMBOL } from "@/lib/constants";
import { ShareRing } from "@/components/asset/ShareRing";
import { StatusBadge } from "@/components/ui/StatusBadge";

const COLORS = ["#b85438", "#65705a", "#171512", "#c7a17a", "#87917a"];

export function AssetCard({
  asset,
  address,
  members,
  yourShareBps,
  buyoutActive,
}: {
  asset: AssetAccount;
  address: Address;
  members: MemberAccount[];
  yourShareBps?: number;
  buyoutActive?: boolean;
}) {
  const slices = members
    .filter((member) => member.shareBps > 0)
    .map((member, index) => ({
      label: shortAddress(member.owner, 4),
      shareBps: member.shareBps,
      color: COLORS[index % COLORS.length],
    }));

  return (
    <Link
      href={`/app/asset/${address}`}
      className="group block overflow-hidden rounded-md border border-line bg-paper-2 transition-all duration-200 hover:-translate-y-0.5 hover:border-line-strong hover:shadow-[0_18px_50px_rgba(23,21,18,0.07)]"
    >
      <div className="relative h-[190px] overflow-hidden bg-sand">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={asset.imageUrl || "/photo-1523987355523-c7b5b0dd90a7.jpg"}
          alt={asset.name}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
        <div className="absolute inset-x-0 top-0 flex items-start justify-between p-3">
          <StatusBadge status={asset.status} tone="image" />
          {buyoutActive ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-white/30 bg-black/35 px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.1em] text-white backdrop-blur-[2px]">
              Exit live
            </span>
          ) : null}
        </div>
        <div className="absolute bottom-3 right-3 rounded-md border border-white/20 bg-white/10 p-1.5 backdrop-blur-[3px]">
          <ShareRing members={slices} size={68} stroke={6} centerValue="" />
        </div>
      </div>
      <div className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted">
              {asset.category}
            </p>
            <h3 className="mt-1 truncate font-display text-[21px] leading-tight tracking-[-0.03em]">
              {asset.name}
            </h3>
          </div>
          <ArrowUpRight
            size={16}
            className="mt-1 shrink-0 text-muted transition-colors group-hover:text-ink"
          />
        </div>
        <div className="mt-4 flex items-end justify-between border-t border-line pt-3">
          <div>
            <p className="font-mono text-[9px] uppercase tracking-[0.1em] text-muted">
              Stated value
            </p>
            <p className="mt-0.5 font-mono text-[13px]">
              {formatUsdc(asset.assetValue)} {PAYMENT_SYMBOL}
            </p>
          </div>
          <div className="text-right">
            <p className="font-mono text-[9px] uppercase tracking-[0.1em] text-muted">
              {yourShareBps ? "Your share" : "Owners"}
            </p>
            <p className="mt-0.5 font-mono text-[13px]">
              {yourShareBps ? formatBps(yourShareBps) : asset.memberCount}
            </p>
          </div>
          <div className="flex items-center gap-1 font-mono text-[10px] text-muted">
            <Users size={11} />
            {asset.memberCount}
          </div>
        </div>
      </div>
    </Link>
  );
}

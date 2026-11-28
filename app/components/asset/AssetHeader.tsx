import type { Address } from "@solana/kit";
import type { AssetAccount } from "@/lib/solana/accounts";
import type { MemberRow } from "@/lib/types";
import { StatusStamp } from "@/components/ui/StatusStamp";
import { Address as AddressLabel } from "@/components/ui/Address";
import { formatBps, formatDate, formatUsdc } from "@/lib/format";
import { PAYMENT_SYMBOL } from "@/lib/constants";

export function AssetHeader({
  asset,
  assetAddress,
  members,
  myMember,
  vaultAmount,
}: {
  asset: AssetAccount;
  assetAddress: Address;
  members: MemberRow[];
  myMember?: MemberRow;
  vaultAmount: bigint;
}) {
  const activeMembers = members.filter(
    (member) => member.data.shareBps > 0 && member.data.status === "Active",
  ).length;

  return (
    <div className="grid gap-6 border-b border-line pb-6 lg:grid-cols-[1.05fr_0.95fr] lg:gap-8">
      <div>
        <div className="overflow-hidden border border-line bg-sand">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={asset.imageUrl || "/photo-1523987355523-c7b5b0dd90a7.jpg"}
            alt={asset.name}
            className="h-[240px] w-full object-cover sm:h-[310px]"
          />
        </div>
        <div className="mt-2 flex items-center justify-between gap-3">
          <p className="font-mono text-[9px] uppercase tracking-[0.07em] text-muted">
            Asset record / {asset.category}
          </p>
          <p className="font-mono text-[9px] text-muted">
            Registered {formatDate(asset.createdAt)}
          </p>
        </div>
      </div>

      <div className="flex min-w-0 flex-col justify-between">
        <div>
          <div className="flex items-center justify-between gap-3">
            <p className="eyebrow">Asset record</p>
            <StatusStamp status={asset.status} />
          </div>
          <h1
            className="mt-2 font-display text-[clamp(2rem,3.8vw,2.8rem)] leading-[1.02] tracking-[-0.04em]"
            data-testid="asset-name"
          >
            {asset.name}
          </h1>
          <p className="mt-2.5 max-w-[540px] text-[12px] leading-relaxed text-ink-2">
            {asset.description}
          </p>
          <div className="mt-3 flex items-center gap-1.5">
            <span className="font-mono text-[9px] uppercase tracking-[0.07em] text-muted">
              Asset PDA
            </span>
            <AddressLabel value={assetAddress} copy chars={5} />
          </div>
        </div>

        <dl className="mt-5 grid grid-cols-2 gap-x-5 gap-y-3 border-t border-line pt-4 sm:grid-cols-3">
          <div>
            <dt className="eyebrow">Stated value</dt>
            <dd className="mt-0.5 font-mono text-[13px]">
              {formatUsdc(asset.assetValue)}{" "}
              <span className="text-[9px] text-muted">{PAYMENT_SYMBOL}</span>
            </dd>
          </div>
          <div>
            <dt className="eyebrow">Your share</dt>
            <dd className="mt-0.5 font-mono text-[13px]">
              {myMember ? formatBps(myMember.data.shareBps) : "None"}
            </dd>
          </div>
          <div>
            <dt className="eyebrow">Maintenance vault</dt>
            <dd className="mt-0.5 font-mono text-[13px]">
              {formatUsdc(vaultAmount)}{" "}
              <span className="text-[9px] text-muted">{PAYMENT_SYMBOL}</span>
            </dd>
          </div>
          <div>
            <dt className="eyebrow">Active owners</dt>
            <dd className="mt-0.5 font-mono text-[13px]">{activeMembers}</dd>
          </div>
          <div>
            <dt className="eyebrow">Authority</dt>
            <dd className="mt-0.5">
              <AddressLabel value={asset.authority} chars={4} copy />
            </dd>
          </div>
          <div>
            <dt className="eyebrow">Document</dt>
            <dd className="mt-0.5 font-mono text-[10px] text-muted">
              {Array.from(asset.documentHash)
                .slice(0, 6)
                .map((byte) => byte.toString(16).padStart(2, "0"))
                .join("")}
              ...
            </dd>
          </div>
        </dl>
      </div>
    </div>
  );
}

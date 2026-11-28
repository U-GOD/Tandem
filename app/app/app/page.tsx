"use client";

import Link from "next/link";
import { ArrowRight, ArrowUpRight, Plus } from "lucide-react";
import { useProgramData } from "@/lib/hooks/useProgramData";
import { useSolana } from "@/app/providers";
import { StatusStamp } from "@/components/ui/StatusStamp";
import { Countdown } from "@/components/ui/Countdown";
import { buttonClasses } from "@/components/ui/Button";
import {
  formatBps,
  formatDate,
  formatDateTime,
  formatInstruction,
  formatUsdc,
  shortAddress,
} from "@/lib/format";
import { PAYMENT_SYMBOL } from "@/lib/constants";
import { buildRegistryRecords } from "@/lib/records";
import { useActivity } from "@/lib/hooks/useActivity";

export default function RegistryPage() {
  const { address, demoIdentities } = useSolana();
  const { accounts, isLoading, error, mutate } = useProgramData();
  const activity = useActivity(4);

  const assets = accounts
    .filter((account) => account.kind === "Asset")
    .sort((a, b) => Number(b.data.createdAt - a.data.createdAt));
  const members = accounts.filter((account) => account.kind === "Member");
  const buyouts = accounts.filter((account) => account.kind === "Buyout");

  const names: Record<string, string> = {};
  for (const identity of demoIdentities) {
    names[identity.address] = identity.name;
  }
  const records = buildRegistryRecords(accounts, names).slice(0, 5);

  const memberFor = (assetAddress: string) =>
    address
      ? members.find(
          (member) =>
            member.data.asset === assetAddress &&
            member.data.owner === address &&
            member.data.shareBps > 0,
        )?.data
      : undefined;

  const activeMemberCount = (assetAddress: string) =>
    members.filter(
      (member) =>
        member.data.asset === assetAddress &&
        member.data.shareBps > 0 &&
        member.data.status === "Active",
    ).length;

  const openExits = buyouts
    .filter(
      (buyout) =>
        buyout.data.status === "Committing" ||
        buyout.data.status === "Revealing",
    )
    .sort((a, b) => Number(b.data.createdAt - a.data.createdAt));

  const totalOwners = assets.reduce(
    (sum, asset) => sum + activeMemberCount(asset.address),
    0,
  );

  const summary = `${assets.length} tandem${assets.length === 1 ? "" : "s"} · ${totalOwners} active owner${totalOwners === 1 ? "" : "s"} · ${openExits.length} open exit${openExits.length === 1 ? "" : "s"}`;

  return (
    <div>
      <div className="flex flex-col justify-between gap-4 border-b border-line pb-5 sm:flex-row sm:items-end">
        <div>
          <p className="eyebrow">Registry</p>
          <h1 className="mt-1.5 font-display text-[38px] leading-none tracking-[-0.04em]">
            Tandems
          </h1>
          <p className="mt-2 max-w-[520px] text-[12px] leading-relaxed text-muted">
            Every shared asset, its owners, and its current exit market. Open a
            tandem to inspect the cap table or move a share.
          </p>
        </div>
        <Link href="/app/create" className={buttonClasses("primary", "md")}>
          <Plus size={13} /> New tandem
        </Link>
      </div>

      <div className="flex items-center justify-between gap-4 border-b border-line py-2.5">
        <p className="font-mono text-[10px] uppercase tracking-[0.07em] text-muted">
          {isLoading ? "Reading registry..." : summary}
        </p>
        {address ? (
          <p className="hidden font-mono text-[10px] text-muted sm:block">
            Signed in as {shortAddress(address, 4)}
          </p>
        ) : (
          <p className="hidden font-mono text-[10px] text-muted sm:block">
            Read-only view
          </p>
        )}
      </div>

      {error ? (
        <div className="py-10">
          <p className="text-[13px] text-oxide-ink">
            The registry could not be read from the RPC.
          </p>
          <button
            type="button"
            onClick={() => mutate()}
            className="mt-2 text-[12px] underline decoration-line-strong underline-offset-3 hover:decoration-ink"
          >
            Try again
          </button>
        </div>
      ) : (
        <div className="grid gap-8 pt-5 xl:grid-cols-[minmax(0,1fr)_300px]">
          <section className="order-1 min-w-0">
            {isLoading ? (
              <div className="py-12">
                <p className="text-[12px] text-muted">Reading assets...</p>
                <span className="mt-3 block h-px w-full animate-pulse bg-line-strong" />
              </div>
            ) : assets.length === 0 ? (
              <div className="border-y border-line py-14">
                <p className="font-display text-[26px] tracking-[-0.03em]">
                  No tandems registered.
                </p>
                <p className="mt-2 max-w-[400px] text-[12px] leading-relaxed text-muted">
                  Register the first shared asset. You begin with the full cap
                  table and invite co-owners from the asset page.
                </p>
                <Link
                  href="/app/create"
                  className={buttonClasses("primary", "md", "mt-5")}
                >
                  Register an asset <ArrowRight size={13} />
                </Link>
              </div>
            ) : (
              <table className="data-table stack-table">
                <thead>
                  <tr>
                    <th>Asset</th>
                    <th>Status</th>
                    <th className="right">Members</th>
                    <th className="right">Your share</th>
                    <th className="right">Stated value</th>
                    <th className="right">Exit</th>
                  </tr>
                </thead>
                <tbody>
                  {assets.map((asset) => {
                    const share = memberFor(asset.address);
                    const exit = openExits.find(
                      (buyout) => buyout.data.asset === asset.address,
                    );
                    return (
                      <tr key={asset.address}>
                        <td data-label="Asset">
                          <Link
                            href={`/app/asset/${asset.address}`}
                            className="group flex items-center gap-3"
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={
                                asset.data.imageUrl ||
                                "/photo-1523987355523-c7b5b0dd90a7.jpg"
                              }
                              alt=""
                              className="h-10 w-10 shrink-0 rounded-xs border border-line object-cover"
                            />
                            <span className="min-w-0">
                              <span className="block truncate text-[12px] font-medium text-ink group-hover:underline group-hover:decoration-line-strong group-hover:underline-offset-3">
                                {asset.data.name}
                              </span>
                              <span className="mt-0.5 block truncate font-mono text-[9px] uppercase tracking-[0.06em] text-muted">
                                {asset.data.category} ·{" "}
                                {shortAddress(asset.address, 4)}
                              </span>
                            </span>
                          </Link>
                        </td>
                        <td data-label="Status">
                          <StatusStamp status={asset.data.status} />
                        </td>
                        <td data-label="Members" className="right font-mono">
                          {activeMemberCount(asset.address)}
                        </td>
                        <td data-label="Your share" className="right font-mono">
                          {share ? formatBps(share.shareBps) : "None"}
                        </td>
                        <td data-label="Stated value" className="right font-mono">
                          {formatUsdc(asset.data.assetValue)}{" "}
                          <span className="text-[9px] text-muted">
                            {PAYMENT_SYMBOL}
                          </span>
                        </td>
                        <td data-label="Exit" className="right">
                          {exit ? (
                            <Link
                              href={`/app/asset/${asset.address}`}
                              className="inline-flex items-center gap-1.5 text-[10px] text-oxide-ink"
                            >
                              <StatusStamp status={exit.data.status} compact />
                              <ArrowUpRight size={11} />
                            </Link>
                          ) : (
                            <span className="font-mono text-[10px] text-muted">
                              None
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}

            {records.length > 0 ? (
              <div className="mt-8 border-t border-line pt-5">
                <div className="flex items-end justify-between border-b border-line pb-2">
                  <div>
                    <p className="eyebrow">Record</p>
                    <h2 className="mt-1 font-display text-[23px] tracking-[-0.03em]">
                      Recent activity
                    </h2>
                  </div>
                  <Link
                    href="/app/activity"
                    className="inline-flex items-center gap-1 text-[10px] text-muted transition-colors hover:text-ink"
                  >
                    Full activity <ArrowUpRight size={11} />
                  </Link>
                </div>
                <table className="data-table stack-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Entry</th>
                      <th>Asset</th>
                      <th>Detail</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {records.map((record, index) => (
                      <tr key={`${record.action}-${record.date}-${index}`}>
                        <td data-label="Date" className="text-[11px] text-muted">
                          {formatDate(record.date)}
                        </td>
                        <td data-label="Entry" className="text-[12px] font-medium">
                          {record.action}
                        </td>
                        <td data-label="Asset" className="text-[11px] text-ink-2">
                          {record.asset}
                        </td>
                        <td data-label="Detail" className="text-[11px] text-ink-2">
                          {record.detail}
                        </td>
                        <td data-label="Status">
                          <StatusStamp status={record.status} compact />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}

            {activity.rows.length > 0 ? (
              <div className="mt-8 border-t border-line pt-5">
                <div className="flex items-end justify-between border-b border-line pb-2">
                  <div>
                    <p className="eyebrow">Signatures</p>
                    <h2 className="mt-1 font-display text-[23px] tracking-[-0.03em]">
                      Latest transactions
                    </h2>
                  </div>
                  <Link
                    href="/app/activity"
                    className="inline-flex items-center gap-1 text-[10px] text-muted transition-colors hover:text-ink"
                  >
                    Full log <ArrowUpRight size={11} />
                  </Link>
                </div>
                <table className="data-table stack-table">
                  <thead>
                    <tr>
                      <th>Time</th>
                      <th>Instruction</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activity.rows.slice(0, 4).map((row) => (
                      <tr key={row.signature}>
                        <td data-label="Time" className="text-[11px] text-muted">
                          {row.blockTime ? formatDateTime(row.blockTime) : "None"}
                        </td>
                        <td data-label="Instruction" className="text-[11px]">
                          {formatInstruction(row.instruction)}
                        </td>
                        <td data-label="Status">
                          <StatusStamp
                            status={row.error ? "Failed" : "Confirmed"}
                            compact
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}
          </section>

          <aside className="order-2 space-y-6">
            <section>
              <div className="flex items-center justify-between border-b border-line pb-2">
                <p className="eyebrow">Open exits</p>
                <span className="font-mono text-[10px] text-muted">
                  {openExits.length}
                </span>
              </div>
              {openExits.length === 0 ? (
                <p className="py-4 text-[11px] leading-relaxed text-muted">
                  No exits are open. An active owner can open one from an asset
                  page.
                </p>
              ) : (
                <div className="divide-y divide-line">
                  {openExits.map((buyout) => {
                    const asset = assets.find(
                      (item) => item.address === buyout.data.asset,
                    );
                    return (
                      <Link
                        key={buyout.address}
                        href={`/app/asset/${buyout.data.asset}`}
                        className="block py-3 transition-colors hover:bg-paper-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="min-w-0 truncate text-[12px] font-medium">
                            {asset?.data.name ?? "Tandem"}
                          </p>
                          <StatusStamp status={buyout.data.status} compact />
                        </div>
                        <p className="mt-1 font-mono text-[9px] uppercase tracking-[0.06em] text-muted">
                          reserve {formatUsdc(buyout.data.reservePrice)}{" "}
                          {PAYMENT_SYMBOL} · seller{" "}
                          {shortAddress(buyout.data.seller, 3)}
                        </p>
                        <Countdown
                          target={
                            buyout.data.status === "Committing"
                              ? buyout.data.commitDeadline
                              : buyout.data.revealDeadline
                          }
                          label={
                            buyout.data.status === "Committing"
                              ? "Commit closes in"
                              : "Reveal closes in"
                          }
                          className="mt-2"
                        />
                      </Link>
                    );
                  })}
                </div>
              )}
            </section>

            <section>
              <div className="border-b border-line pb-2">
                <p className="eyebrow">Registry rules</p>
              </div>
              <dl className="divide-y divide-line">
                {[
                  ["Title", "Held by the Asset PDA"],
                  ["Bids", "Sealed until the commit window closes"],
                  ["Settlement", "1 percent fee, atomic share transfer"],
                ].map(([label, value]) => (
                  <div key={label} className="py-2.5">
                    <dt className="font-mono text-[9px] uppercase tracking-[0.08em] text-muted">
                      {label}
                    </dt>
                    <dd className="mt-0.5 text-[11px] leading-relaxed text-ink-2">
                      {value}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          </aside>
        </div>
      )}
    </div>
  );
}

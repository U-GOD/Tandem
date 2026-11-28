import type { Address } from "@solana/kit";
import type { DecodedAccount } from "@/lib/solana/accounts";
import { formatBps, formatUsdc, shortAddress } from "@/lib/format";
import { PAYMENT_SYMBOL } from "@/lib/constants";

export type RegistryRecord = {
  date: bigint;
  action: string;
  asset: string;
  assetAddress: string;
  detail: string;
  status: string;
};

export function buildRegistryRecords(
  accounts: DecodedAccount[],
  names: Record<string, string>,
  assetFilter?: Address | string,
): RegistryRecord[] {
  const assets = accounts.filter((account) => account.kind === "Asset");
  const assetMap = new Map(
    assets.map((asset) => [asset.address, asset.data]),
  );
  const records: RegistryRecord[] = [];

  for (const asset of assets) {
    if (assetFilter && asset.address !== assetFilter) continue;
    records.push({
      date: asset.data.createdAt,
      action: "Asset registered",
      asset: asset.data.name,
      assetAddress: asset.address,
      detail: "Title minted into the program vault.",
      status: asset.data.status,
    });
  }

  for (const account of accounts) {
    if (account.kind !== "Expense") continue;
    if (assetFilter && account.data.asset !== assetFilter) continue;
    const asset = assetMap.get(account.data.asset);
    if (!asset) continue;
    records.push({
      date: account.data.createdAt,
      action: "Maintenance expense",
      asset: asset.name,
      assetAddress: account.data.asset,
      detail: `${account.data.category} for ${formatUsdc(account.data.amount)} ${PAYMENT_SYMBOL}.`,
      status: account.data.status,
    });
  }

  for (const account of accounts) {
    if (account.kind !== "Dissolution") continue;
    if (assetFilter && account.data.asset !== assetFilter) continue;
    const asset = assetMap.get(account.data.asset);
    if (!asset) continue;
    records.push({
      date: account.data.createdAt,
      action: "Dissolution proposed",
      asset: asset.name,
      assetAddress: account.data.asset,
      detail: `Title to ${names[account.data.titleRecipient] ?? shortAddress(account.data.titleRecipient, 4)}; ${formatBps(account.data.approvalWeightBps)} approved.`,
      status: "Proposed",
    });
    if (account.data.executed) {
      records.push({
        date: account.data.executedAt,
        action: "Dissolution executed",
        asset: asset.name,
        assetAddress: account.data.asset,
        detail: `Title transferred; ${formatUsdc(account.data.vaultSnapshot)} ${PAYMENT_SYMBOL} claimable pro rata.`,
        status: "Dissolved",
      });
    }
  }

  for (const account of accounts) {
    if (account.kind !== "Buyout") continue;
    if (assetFilter && account.data.asset !== assetFilter) continue;
    const asset = assetMap.get(account.data.asset);
    if (!asset) continue;
    records.push({
      date: account.data.createdAt,
      action: "Exit market",
      asset: asset.name,
      assetAddress: account.data.asset,
      detail: `${names[account.data.seller] ?? shortAddress(account.data.seller, 4)} opened ${formatBps(account.data.sellerShareBps)} at ${formatUsdc(account.data.reservePrice)} ${PAYMENT_SYMBOL} reserve.`,
      status: account.data.status,
    });
  }

  return records.sort((a, b) => Number(b.date - a.date));
}

import { Buffer } from "buffer";
import { BN } from "@anchor-lang/core";
import {
  getBase58Decoder,
  getBase64Encoder,
  type Address,
  type Rpc,
  type ReadonlyUint8Array,
  type SolanaRpcApi,
} from "@solana/kit";
import {
  accountsCoder,
  accountDiscriminator,
  discriminatorMap,
  PROGRAM_ADDRESS,
} from "./program";

const base64Encoder = getBase64Encoder();
const base58Decoder = getBase58Decoder();

export type AssetStatus = "Funding" | "Active" | "Buyout" | "Dissolved";
export type MemberStatus = "Active" | "Exiting" | "Exited";
export type BuyoutStatus = "Committing" | "Revealing" | "Settled" | "Cancelled";
export type BidStatus = "Committed" | "Revealed" | "Won" | "Refunded";
export type ExpenseStatus = "Pending" | "Paid" | "Rejected";

export type AssetAccount = {
  creator: Address;
  authority: Address;
  titleMint: Address;
  paymentMint: Address;
  usdcVault: Address;
  titleVault: Address;
  assetNonce: bigint;
  name: string;
  category: string;
  description: string;
  imageUrl: string;
  documentHash: number[];
  assetValue: bigint;
  creatorMinShareBps: number;
  memberCount: number;
  buyoutIndex: number;
  expenseIndex: number;
  status: AssetStatus;
  createdAt: bigint;
  bump: number;
};

export type MemberAccount = {
  asset: Address;
  owner: Address;
  shareBps: number;
  contributed: bigint;
  joinedAt: bigint;
  status: MemberStatus;
  bump: number;
};

export type BuyoutAccount = {
  asset: Address;
  index: number;
  seller: Address;
  sellerShareBps: number;
  reservePrice: bigint;
  commitDeadline: bigint;
  revealDeadline: bigint;
  highestBidder: Address | null;
  highestAmount: bigint;
  bidCount: number;
  status: BuyoutStatus;
  createdAt: bigint;
  bump: number;
};

export type BidAccount = {
  buyout: Address;
  bidder: Address;
  commitment: number[];
  escrowAmount: bigint;
  revealedAmount: bigint;
  status: BidStatus;
  bump: number;
};

export type ExpenseAccount = {
  asset: Address;
  index: number;
  proposer: Address;
  payee: Address;
  amount: bigint;
  category: string;
  receiptHash: number[];
  approvals: Address[];
  approvalWeightBps: number;
  status: ExpenseStatus;
  createdAt: bigint;
  bump: number;
};

export type DissolutionAccount = {
  asset: Address;
  proposer: Address;
  titleRecipient: Address;
  approvals: Address[];
  approvalWeightBps: number;
  vaultSnapshot: bigint;
  claimedWeightBps: number;
  executed: boolean;
  createdAt: bigint;
  executedAt: bigint;
  bump: number;
};

export type ConfigAccount = {
  admin: Address;
  treasury: Address;
  treasuryMint: Address;
  feeBps: number;
  paused: boolean;
  bump: number;
};

export type DecodedAccount =
  | { kind: "Asset"; address: Address; data: AssetAccount }
  | { kind: "Member"; address: Address; data: MemberAccount }
  | { kind: "Buyout"; address: Address; data: BuyoutAccount }
  | { kind: "Bid"; address: Address; data: BidAccount }
  | { kind: "Expense"; address: Address; data: ExpenseAccount }
  | { kind: "Dissolution"; address: Address; data: DissolutionAccount }
  | { kind: "Config"; address: Address; data: ConfigAccount };

const camel = (key: string) =>
  key.replace(/_([a-z])/g, (_, letter: string) => letter.toUpperCase());

function isBnObject(value: unknown): value is { Bn: bigint } {
  return (
    Boolean(value) &&
    typeof value === "object" &&
    "Bn" in (value as Record<string, unknown>) &&
    typeof (value as { Bn: unknown }).Bn === "bigint"
  );
}

function pubkeyFromBn(value: { Bn: bigint }): string {
  let hex = value.Bn.toString(16);
  if (hex.length > 64) hex = hex.slice(-64);
  hex = hex.padStart(64, "0");
  const bytes = new Uint8Array(32);
  for (let index = 0; index < 32; index += 1) {
    bytes[index] = Number.parseInt(hex.slice(index * 2, index * 2 + 2), 16);
  }
  return base58Decoder.decode(bytes);
}

export function normalize(value: unknown): unknown {
  if (BN.isBN(value)) return BigInt((value as BN).toString());
  if (
    value &&
    typeof value === "object" &&
    typeof (value as { toBase58?: unknown }).toBase58 === "function"
  ) {
    return (value as { toBase58: () => string }).toBase58();
  }
  if (isBnObject(value)) return pubkeyFromBn(value);
  if (Array.isArray(value)) return value.map(normalize);
  if (value && typeof value === "object") {
    const result: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(value)) {
      result[camel(key)] = normalize(item);
    }
    return result;
  }
  return value;
}

export function enumName(value: unknown): string {
  if (typeof value === "string") return value;
  if (value && typeof value === "object") {
    const keys = Object.keys(value);
    return keys[0] ?? "Unknown";
  }
  return "Unknown";
}

function normalizeStatus<T extends string>(value: unknown): T {
  return enumName(value) as T;
}

function dataBytes(data: unknown): ReadonlyUint8Array {
  if (Array.isArray(data)) {
    const [encoded] = data as [string, string];
    return base64Encoder.encode(encoded);
  }
  if (typeof data === "string") {
    return base64Encoder.encode(data);
  }
  return data as Uint8Array;
}

export async function fetchAccount<T>(
  rpc: Rpc<SolanaRpcApi>,
  accountAddress: Address,
  accountName: string,
): Promise<T | null> {
  const { value } = await rpc.getAccountInfo(accountAddress, {
    encoding: "base64",
  }).send();
  if (!value || value.owner !== PROGRAM_ADDRESS) return null;
  const bytes = Buffer.from(dataBytes(value.data));
  const discriminator = accountDiscriminator(accountName);
  if (!bytes.subarray(0, 8).equals(Buffer.from(discriminator))) return null;
  return normalize(accountsCoder.decode(accountName, bytes)) as T;
}

export async function fetchAllAccounts(
  rpc: Rpc<SolanaRpcApi>,
): Promise<DecodedAccount[]> {
  const response = await rpc
    .getProgramAccounts(PROGRAM_ADDRESS, { encoding: "base64" })
    .send();
  const names = discriminatorMap();
  const decoded: DecodedAccount[] = [];
  for (const item of response) {
    const bytes = Buffer.from(dataBytes(item.account.data));
    if (bytes.length < 8) continue;
    const name = names.get(bytes.subarray(0, 8).toString("hex"));
    if (!name) continue;
    try {
      const data = normalize(accountsCoder.decode(name, bytes)) as any;
      if (name === "Asset") {
        data.status = normalizeStatus<AssetStatus>(data.status);
        decoded.push({ kind: "Asset", address: item.pubkey, data });
      } else if (name === "Member") {
        data.status = normalizeStatus<MemberStatus>(data.status);
        decoded.push({ kind: "Member", address: item.pubkey, data });
      } else if (name === "Buyout") {
        data.status = normalizeStatus<BuyoutStatus>(data.status);
        decoded.push({ kind: "Buyout", address: item.pubkey, data });
      } else if (name === "Bid") {
        data.status = normalizeStatus<BidStatus>(data.status);
        decoded.push({ kind: "Bid", address: item.pubkey, data });
      } else if (name === "Expense") {
        data.status = normalizeStatus<ExpenseStatus>(data.status);
        decoded.push({ kind: "Expense", address: item.pubkey, data });
      } else if (name === "Dissolution") {
        decoded.push({ kind: "Dissolution", address: item.pubkey, data });
      } else if (name === "Config") {
        decoded.push({ kind: "Config", address: item.pubkey, data });
      }
    } catch {
      // Ignore malformed or unknown accounts; do not let one bad account break the app.
    }
  }
  return decoded;
}

export function groupByAsset<T extends { asset: Address }>(
  accounts: T[],
  asset: Address,
): T[] {
  return accounts.filter((account) => account.asset === asset);
}

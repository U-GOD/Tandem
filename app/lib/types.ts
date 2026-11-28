import type { Address } from "@solana/kit";
import type {
  AssetAccount,
  BidAccount,
  BuyoutAccount,
  ExpenseAccount,
  MemberAccount,
} from "./solana/accounts";

export type AssetRow = { address: Address; data: AssetAccount };
export type MemberRow = { address: Address; data: MemberAccount };
export type BuyoutRow = { address: Address; data: BuyoutAccount };
export type BidRow = { address: Address; data: BidAccount };
export type ExpenseRow = { address: Address; data: ExpenseAccount };

import { BorshAccountsCoder, BorshInstructionCoder, BN } from "@anchor-lang/core";
import { Buffer } from "buffer";
import {
  AccountRole,
  address,
  getAddressEncoder,
  getProgramDerivedAddress,
  type Address,
  type Instruction,
  type ReadonlyUint8Array,
} from "@solana/kit";
import idl from "@/lib/idl/tandem.json";
import { PROGRAM_ID } from "@/lib/constants";

export const TANDEM_IDL = idl as any;
export const PROGRAM_ADDRESS = address(PROGRAM_ID);
export const instructionCoder = new BorshInstructionCoder(TANDEM_IDL);
export const accountsCoder = new BorshAccountsCoder(TANDEM_IDL);

const addressEncoder = getAddressEncoder();
const textEncoder = new TextEncoder();

export const TOKEN_PROGRAM_ADDRESS = address(
  "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA",
);
export const SYSTEM_PROGRAM_ADDRESS = address(
  "11111111111111111111111111111111",
);
export const ASSOCIATED_TOKEN_PROGRAM_ADDRESS = address(
  "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL",
);

export function pubkeyArg(value: Address) {
  const bytes = addressEncoder.encode(value);
  return { toBuffer: () => Buffer.from(bytes) };
}

export function bn(value: bigint | number | string): BN {
  return new BN(value.toString());
}

export function u32Le(value: number): Uint8Array {
  const bytes = new Uint8Array(4);
  new DataView(bytes.buffer).setUint32(0, value, true);
  return bytes;
}

export function u64Le(value: bigint): Uint8Array {
  const bytes = new Uint8Array(8);
  new DataView(bytes.buffer).setBigUint64(0, value, true);
  return bytes;
}

export async function findPda(seeds: ReadonlyUint8Array[]): Promise<Address> {
  const [pda] = await getProgramDerivedAddress({
    programAddress: PROGRAM_ADDRESS,
    seeds,
  });
  return pda;
}

export async function findConfigPda(): Promise<Address> {
  return findPda([textEncoder.encode("config")]);
}

export async function findAssetPda(
  creator: Address,
  nonce: bigint,
): Promise<Address> {
  return findPda([
    textEncoder.encode("asset"),
    addressEncoder.encode(creator),
    u64Le(nonce),
  ]);
}

export async function findTitleMintPda(asset: Address): Promise<Address> {
  return findPda([textEncoder.encode("title_mint"), addressEncoder.encode(asset)]);
}

export async function findUsdcVaultPda(asset: Address): Promise<Address> {
  return findPda([
    textEncoder.encode("usdc_vault"),
    addressEncoder.encode(asset),
  ]);
}

export async function findTitleVaultPda(asset: Address): Promise<Address> {
  return findPda([
    textEncoder.encode("title_vault"),
    addressEncoder.encode(asset),
  ]);
}

export async function findMemberPda(
  asset: Address,
  owner: Address,
): Promise<Address> {
  return findPda([
    textEncoder.encode("member"),
    addressEncoder.encode(asset),
    addressEncoder.encode(owner),
  ]);
}

export async function findBuyoutPda(
  asset: Address,
  index: number,
): Promise<Address> {
  return findPda([
    textEncoder.encode("buyout"),
    addressEncoder.encode(asset),
    u32Le(index),
  ]);
}

export async function findBidPda(
  buyout: Address,
  bidder: Address,
): Promise<Address> {
  return findPda([
    textEncoder.encode("bid"),
    addressEncoder.encode(buyout),
    addressEncoder.encode(bidder),
  ]);
}

export async function findBidVaultPda(bid: Address): Promise<Address> {
  return findPda([
    textEncoder.encode("bid_vault"),
    addressEncoder.encode(bid),
  ]);
}

export async function findExpensePda(
  asset: Address,
  index: number,
): Promise<Address> {
  return findPda([
    textEncoder.encode("expense"),
    addressEncoder.encode(asset),
    u32Le(index),
  ]);
}

export async function findDissolutionPda(asset: Address): Promise<Address> {
  return findPda([
    textEncoder.encode("dissolution"),
    addressEncoder.encode(asset),
  ]);
}

export function buildInstruction(
  name: string,
  args: Record<string, unknown>,
  accounts: Record<string, Address>,
): Instruction {
  const definition = TANDEM_IDL.instructions.find(
    (instruction: { name: string }) => instruction.name === name,
  );
  if (!definition) throw new Error(`Unknown instruction: ${name}`);
  const data = instructionCoder.encode(name, args);
  const accountMetas = definition.accounts.map(
    (account: {
      name: string;
      writable?: boolean;
      signer?: boolean;
    }) => {
      const camelName = account.name.replace(/_([a-z])/g, (_, letter: string) =>
        letter.toUpperCase(),
      );
      const accountAddress = accounts[account.name] ?? accounts[camelName];
      if (!accountAddress) {
        throw new Error(`Missing account for ${name}: ${account.name}`);
      }
      const role = account.signer
        ? account.writable
          ? AccountRole.WRITABLE_SIGNER
          : AccountRole.READONLY_SIGNER
        : account.writable
          ? AccountRole.WRITABLE
          : AccountRole.READONLY;
      return { address: accountAddress, role };
    },
  );
  return {
    programAddress: PROGRAM_ADDRESS,
    accounts: accountMetas,
    data: new Uint8Array(data),
  };
}

export function accountDiscriminator(accountName: string): Uint8Array {
  const account = TANDEM_IDL.accounts.find(
    (item: { name: string }) => item.name === accountName,
  );
  if (!account?.discriminator) {
    throw new Error(`Missing discriminator for ${accountName}`);
  }
  return new Uint8Array(account.discriminator);
}

export function discriminatorMap(): Map<string, string> {
  const map = new Map<string, string>();
  for (const account of TANDEM_IDL.accounts) {
    map.set(Buffer.from(account.discriminator).toString("hex"), account.name);
  }
  return map;
}

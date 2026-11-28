export const PROGRAM_ID =
  process.env.NEXT_PUBLIC_PROGRAM_ID ??
  "HyASuMve8qLDqzgB42qAafskMX14NBWZRMf1atTEmtpe";

export const RPC_URL =
  process.env.NEXT_PUBLIC_SOLANA_RPC_URL ?? "https://api.devnet.solana.com";

export const CLUSTER = process.env.NEXT_PUBLIC_CLUSTER ?? "devnet";

export const PAYMENT_MINT = process.env.NEXT_PUBLIC_PAYMENT_MINT ?? "";

export const DEMO_ASSET = process.env.NEXT_PUBLIC_DEMO_ASSET ?? "";

export const PAYMENT_SYMBOL = "devUSDC";

export function explorerTx(signature: string): string {
  const cluster = CLUSTER === "localnet" ? "custom" : CLUSTER;
  const custom = `&customUrl=${encodeURIComponent(RPC_URL)}`;
  return `https://explorer.solana.com/tx/${signature}?cluster=${cluster}${
    CLUSTER === "localnet" ? custom : ""
  }`;
}

export function explorerAddress(address: string): string {
  const cluster = CLUSTER === "localnet" ? "custom" : CLUSTER;
  const custom = `&customUrl=${encodeURIComponent(RPC_URL)}`;
  return `https://explorer.solana.com/address/${address}?cluster=${cluster}${
    CLUSTER === "localnet" ? custom : ""
  }`;
}

import { createClient, createKeyPairSignerFromBytes } from "@solana/kit";
import { solanaRpc } from "@solana/kit-plugin-rpc";
import { signer } from "@solana/kit-plugin-signer";
import { walletSigner } from "@solana/kit-plugin-wallet";
import { CLUSTER, RPC_URL } from "@/lib/constants";

const chain =
  CLUSTER === "localnet"
    ? "solana:localnet"
    : CLUSTER === "testnet"
      ? "solana:testnet"
      : CLUSTER === "mainnet"
        ? "solana:mainnet"
        : "solana:devnet";

export const walletClient = createClient()
  .use(walletSigner({ chain }))
  .use(
    solanaRpc({
      rpcUrl: RPC_URL,
      transactionConfig: { version: 0 },
    }),
  );

export type WalletClient = Awaited<typeof walletClient>;

export type DemoClient = Awaited<ReturnType<typeof makeDemoClient>>;

async function makeDemoClient(secretKey: Uint8Array) {
  const demoSigner = await createKeyPairSignerFromBytes(secretKey);
  const client = createClient()
    .use(signer(demoSigner))
    .use(
      solanaRpc({
        rpcUrl: RPC_URL,
        transactionConfig: { version: 0 },
      }),
    );
  return { client, signer: demoSigner };
}

export async function createDemoClient(secretKey: Uint8Array) {
  return makeDemoClient(secretKey);
}

export function extractSignature(result: unknown): string {
  const value = result as {
    context?: { signature?: string };
    signature?: string;
    contexts?: Array<{ signature?: string }>;
    results?: Array<{ context?: { signature?: string } }>;
  };
  if (value?.context?.signature) return value.context.signature;
  if (value?.signature) return value.signature;
  if (value?.contexts?.[0]?.signature) return value.contexts[0].signature;
  if (value?.results?.[0]?.context?.signature) {
    return value.results[0].context.signature;
  }
  throw new Error("Transaction was submitted but no signature was returned.");
}

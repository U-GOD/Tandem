"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  useConnect,
  useConnectedWallet,
  useDisconnect,
  useWallets,
  useWalletStatus,
} from "@solana/kit-plugin-wallet/react";
import type { Address, Instruction, TransactionSigner } from "@solana/kit";
import {
  createDemoClient,
  extractSignature,
  walletClient,
  type DemoClient,
  type WalletClient,
} from "@/lib/solana/client";

type DemoIdentity = {
  role: string;
  name: string;
  address: Address;
  client: DemoClient["client"];
};

type DemoKeysFile = {
  identities: Array<{
    role: string;
    name: string;
    secretKey: number[];
  }>;
};

type SolanaContextValue = {
  mode: "wallet" | "demo";
  setMode: (mode: "wallet" | "demo") => void;
  address: Address | null;
  walletAddress: Address | null;
  wallets: readonly any[];
  connect: (wallet: any) => void;
  disconnect: () => void;
  isConnecting: boolean;
  status: string;
  demoAvailable: boolean;
  demoIdentities: Array<{ role: string; name: string; address: Address }>;
  demoRole: string | null;
  setDemoRole: (role: string) => void;
  send: (instructions: Instruction[]) => Promise<string>;
  payerSigner: TransactionSigner | null;
  rpc: WalletClient["rpc"];
  version: number;
  refresh: () => void;
};

const SolanaContext = createContext<SolanaContextValue | null>(null);

export function SolanaProvider({ children }: { children: ReactNode }) {
  const connected = useConnectedWallet(walletClient);
  const wallets = useWallets(walletClient);
  const connectAction = useConnect(walletClient);
  const disconnectAction = useDisconnect(walletClient);
  const status = useWalletStatus(walletClient);

  const [mode, setModeState] = useState<"wallet" | "demo">("wallet");
  const [demoIdentities, setDemoIdentities] = useState<DemoIdentity[]>([]);
  const [demoRole, setDemoRoleState] = useState<string | null>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const storedMode = window.localStorage.getItem("tandem:mode");
    if (storedMode === "demo") setModeState("demo");
    const storedRole = window.localStorage.getItem("tandem:demo-role");
    if (storedRole) setDemoRoleState(storedRole);
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch("/demo-keys.json")
      .then((response) => (response.ok ? response.json() : null))
      .then(async (file: DemoKeysFile | null) => {
        if (!file?.identities?.length || cancelled) return;
        const identities: DemoIdentity[] = [];
        for (const identity of file.identities) {
          try {
            const demo = await createDemoClient(
              Uint8Array.from(identity.secretKey),
            );
            identities.push({
              role: identity.role,
              name: identity.name,
              address: demo.signer.address,
              client: demo.client,
            });
          } catch {
            // Ignore malformed demo keys; the wallet path still works.
          }
        }
        if (cancelled) return;
        setDemoIdentities(identities);
        setDemoRoleState((current) => current ?? identities[0]?.role ?? null);
      })
      .catch(() => {
        // Demo mode is optional.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const activeDemo =
    demoIdentities.find((identity) => identity.role === demoRole) ??
    demoIdentities[0] ??
    null;

  const address: Address | null =
    mode === "demo"
      ? (activeDemo?.address ?? null)
      : connected
        ? (connected.account.address as Address)
        : null;

  const payerSigner: TransactionSigner | null =
    mode === "demo"
      ? (activeDemo?.client.payer ?? null)
      : connected
        ? walletClient.payer
        : null;

  const refresh = useCallback(() => {
    setVersion((current) => current + 1);
  }, []);

  const setMode = useCallback((next: "wallet" | "demo") => {
    setModeState(next);
    window.localStorage.setItem("tandem:mode", next);
  }, []);

  const setDemoRole = useCallback((role: string) => {
    setDemoRoleState(role);
    window.localStorage.setItem("tandem:demo-role", role);
  }, []);

  const send = useCallback(
    async (instructions: Instruction[]) => {
      if (mode === "demo") {
        if (!activeDemo) {
          throw new Error("Choose a demo identity first.");
        }
        const result = await activeDemo.client.sendTransaction(instructions);
        const signature = extractSignature(result);
        refresh();
        return signature;
      }
      if (!connected) {
        throw new Error("Connect a wallet first.");
      }
      const result = await walletClient.sendTransaction(instructions);
      const signature = extractSignature(result);
      refresh();
      return signature;
    },
    [mode, activeDemo, connected, refresh],
  );

  const value = useMemo<SolanaContextValue>(
    () => ({
      mode,
      setMode,
      address,
      walletAddress: connected
        ? (connected.account.address as Address)
        : null,
      wallets,
      connect: (wallet: any) => {
        connectAction.dispatch(wallet);
      },
      disconnect: () => {
        disconnectAction.dispatch();
      },
      isConnecting: connectAction.isRunning,
      status,
      demoAvailable: demoIdentities.length > 0,
      demoIdentities: demoIdentities.map(({ role, name, address }) => ({
        role,
        name,
        address,
      })),
      demoRole,
      setDemoRole,
      send,
      payerSigner,
      rpc: walletClient.rpc,
      version,
      refresh,
    }),
    [
      mode,
      setMode,
      address,
      connected,
      wallets,
      connectAction,
      disconnectAction,
      status,
      demoIdentities,
      demoRole,
      send,
      payerSigner,
      version,
      refresh,
    ],
  );

  return (
    <SolanaContext.Provider value={value}>{children}</SolanaContext.Provider>
  );
}

export function useSolana() {
  const value = useContext(SolanaContext);
  if (!value) throw new Error("useSolana must be used inside SolanaProvider");
  return value;
}

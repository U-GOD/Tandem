"use client";

import { useEffect, useState } from "react";
import useSWR from "swr";
import { address, type Address } from "@solana/kit";
import { useSolana } from "@/app/providers";

export function useTokenBalance(vault: Address | null | undefined) {
  const { rpc, version } = useSolana();
  const { data, error, isLoading } = useSWR(
    vault ? ["token-balance", vault, version] : null,
    () => rpc.getTokenAccountBalance(address(vault!)).send(),
    { revalidateOnFocus: false },
  );
  return {
    amount: data?.value?.amount ? BigInt(data.value.amount) : 0n,
    decimals: data?.value?.decimals ?? 6,
    isLoading,
    error,
  };
}

export function useSignatures(account: Address | null | undefined) {
  const { rpc, version } = useSolana();
  const { data, error, isLoading } = useSWR(
    account ? ["signatures", account, version] : null,
    () =>
      rpc
        .getSignaturesForAddress(address(account!), { limit: 20 })
        .send(),
    { revalidateOnFocus: false },
  );
  return { signatures: data ?? [], error, isLoading };
}

export function useNow() {
  const [now, setNow] = useState(() => Math.floor(Date.now() / 1000));
  useEffect(() => {
    const id = window.setInterval(
      () => setNow(Math.floor(Date.now() / 1000)),
      1000,
    );
    return () => window.clearInterval(id);
  }, []);
  return now;
}

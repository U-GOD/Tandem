"use client";

import useSWR from "swr";
import { useSolana } from "@/app/providers";
import { fetchAllAccounts } from "@/lib/solana/accounts";

export function useProgramData() {
  const { rpc, version } = useSolana();
  const { data, error, isLoading, mutate } = useSWR(
    ["tandem-program-accounts", version],
    () => fetchAllAccounts(rpc),
    {
      revalidateOnFocus: false,
      shouldRetryOnError: false,
    },
  );
  return { accounts: data ?? [], error, isLoading, mutate };
}

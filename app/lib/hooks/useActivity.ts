"use client";

import useSWR from "swr";
import { address } from "@solana/kit";
import { useSolana } from "@/app/providers";
import { PROGRAM_ID } from "@/lib/constants";

export type ActivityRow = {
  signature: string;
  blockTime: number | bigint | null;
  error: unknown;
  instruction: string | null;
};

export function useActivity(limit = 12) {
  const { rpc, version } = useSolana();
  const { data, error, isLoading } = useSWR(
    ["program-activity", version, limit],
    async () => {
      const signatures = await rpc
        .getSignaturesForAddress(address(PROGRAM_ID), {
          limit,
          commitment: "confirmed",
        })
        .send();
      const rows: ActivityRow[] = [];
      for (const signature of signatures) {
        let instruction: string | null = null;
        try {
          const transaction = (await rpc
            .getTransaction(signature.signature, {
              maxSupportedTransactionVersion: 0,
              encoding: "json",
              commitment: "confirmed",
            })
            .send()) as any;
          const logs: string[] = transaction?.meta?.logMessages ?? [];
          const line = logs.find((item) => item.includes("Instruction:"));
          instruction = line
            ? line.split("Instruction:")[1]?.trim() ?? null
            : null;
        } catch {
          instruction = null;
        }
        rows.push({
          signature: signature.signature,
          blockTime: signature.blockTime,
          error: signature.err,
          instruction,
        });
      }
      return rows;
    },
    { revalidateOnFocus: false, shouldRetryOnError: false },
  );
  return { rows: data ?? [], error, isLoading };
}

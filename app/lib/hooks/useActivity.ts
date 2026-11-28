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
      return Promise.all(
        signatures.map(async (signature): Promise<ActivityRow> => {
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
            const instruction = line
              ? line.split("Instruction:")[1]?.trim() ?? null
              : null;
            return {
              signature: signature.signature,
              blockTime: signature.blockTime,
              error: signature.err,
              instruction,
            };
          } catch {
            return {
              signature: signature.signature,
              blockTime: signature.blockTime,
              error: signature.err,
              instruction: null,
            };
          }
        }),
      );
    },
    { revalidateOnFocus: false, shouldRetryOnError: false, refreshInterval: 15000 },
  );
  return { rows: data ?? [], error, isLoading };
}

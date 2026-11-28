"use client";

import { useCallback, useState } from "react";
import type { Instruction } from "@solana/kit";
import { useSolana } from "@/app/providers";

export type TxState = {
  status: "idle" | "pending" | "success" | "error";
  signature?: string;
  error?: string;
};

export function useTx() {
  const { send } = useSolana();
  const [state, setState] = useState<TxState>({ status: "idle" });

  const run = useCallback(
    async (instructions: Instruction[]) => {
      setState({ status: "pending" });
      try {
        const signature = await send(instructions);
        setState({ status: "success", signature });
        return signature;
      } catch (error) {
        const message =
          error instanceof Error ? error.message : String(error ?? "Unknown error");
        setState({ status: "error", error: message });
        throw error;
      }
    },
    [send],
  );

  const reset = useCallback(() => setState({ status: "idle" }), []);

  return { ...state, run, reset };
}

"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { Instruction } from "@solana/kit";
import { useSolana } from "@/app/providers";
import { humanizeError, rawError } from "@/lib/solana/errors";

export type TransactionStatus = "idle" | "pending" | "success" | "error";

export type TransactionState = {
  status: TransactionStatus;
  label: string;
  signature?: string;
  error?: string;
  raw?: string;
};

type TransactionContextValue = TransactionState & {
  run: (label: string, instructions: Instruction[]) => Promise<string>;
  reset: () => void;
  pending: boolean;
};

const TransactionContext = createContext<TransactionContextValue | null>(null);

export function TransactionProvider({ children }: { children: ReactNode }) {
  const { send } = useSolana();
  const [state, setState] = useState<TransactionState>({
    status: "idle",
    label: "",
  });

  const run = useCallback(
    async (label: string, instructions: Instruction[]) => {
      setState({ status: "pending", label });
      try {
        const signature = await send(instructions);
        setState({ status: "success", label, signature });
        return signature;
      } catch (error) {
        setState({
          status: "error",
          label,
          error: humanizeError(error),
          raw: rawError(error),
        });
        throw error;
      }
    },
    [send],
  );

  const reset = useCallback(() => {
    setState({ status: "idle", label: "" });
  }, []);

  const value = useMemo<TransactionContextValue>(
    () => ({
      ...state,
      run,
      reset,
      pending: state.status === "pending",
    }),
    [state, run, reset],
  );

  return (
    <TransactionContext.Provider value={value}>
      {children}
    </TransactionContext.Provider>
  );
}

export function useTransaction() {
  const value = useContext(TransactionContext);
  if (!value) {
    throw new Error("useTransaction must be used inside TransactionProvider");
  }
  return value;
}

"use client";

import { AlertTriangle, Check, ExternalLink, X } from "lucide-react";
import { explorerTx } from "@/lib/constants";
import type { TxState } from "@/lib/hooks/useTx";

export function TxToast({
  state,
  onClose,
  label = "Transaction",
}: {
  state: TxState;
  onClose: () => void;
  label?: string;
}) {
  if (state.status === "idle") return null;
  return (
    <div className="fixed bottom-5 right-5 z-[100] w-[min(380px,calc(100vw-40px))] rounded-md border border-line bg-paper-2 p-4 shadow-[0_24px_80px_rgba(23,21,18,0.18)]">
      <div className="flex items-start gap-3">
        <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-line bg-paper">
          {state.status === "pending" ? (
            <span className="h-3 w-3 animate-spin rounded-full border border-ink border-t-transparent" />
          ) : state.status === "success" ? (
            <Check size={13} className="text-olive" />
          ) : (
            <AlertTriangle size={13} className="text-terracotta" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[12px] font-medium">
            {state.status === "pending"
              ? `${label} pending`
              : state.status === "success"
                ? `${label} confirmed`
                : `${label} failed`}
          </p>
          {state.status === "pending" ? (
            <p className="mt-1 text-[11px] leading-relaxed text-muted">
              Waiting for Solana confirmation. Do not close this tab.
            </p>
          ) : null}
          {state.status === "success" && state.signature ? (
            <a
              href={explorerTx(state.signature)}
              target="_blank"
              rel="noreferrer"
              className="mt-1 inline-flex items-center gap-1 font-mono text-[10px] text-terracotta underline underline-offset-2"
            >
              View on Explorer <ExternalLink size={10} />
            </a>
          ) : null}
          {state.status === "error" ? (
            <p className="mt-1 max-h-24 overflow-auto break-words font-mono text-[10px] leading-relaxed text-muted">
              {state.error}
            </p>
          ) : null}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Dismiss"
          className="text-muted hover:text-ink"
        >
          <X size={14} />
        </button>
      </div>
    </div>
  );
}

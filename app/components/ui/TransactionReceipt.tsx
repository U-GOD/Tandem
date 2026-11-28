"use client";

import { ExternalLink, X } from "lucide-react";
import { explorerTx } from "@/lib/constants";
import { useTransaction } from "@/app/transaction-provider";

export function TransactionReceipt() {
  const { status, label, signature, error, raw, reset } = useTransaction();
  if (status === "idle") return null;

  const state =
    status === "pending" ? "Pending" : status === "success" ? "Confirmed" : "Failed";

  return (
    <div
      role={status === "error" ? "alert" : "status"}
      aria-live="polite"
      className="fixed bottom-0 left-0 z-[130] w-full border-t border-line bg-paper-2 lg:bottom-4 lg:left-[264px] lg:w-[min(430px,calc(100vw-288px))] lg:border"
    >
      <div className="flex items-start gap-3 px-4 py-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <p
              className={`font-mono text-[8px] uppercase tracking-[0.1em] ${
                status === "error" ? "text-seal-ink" : "text-muted"
              }`}
            >
              {state}
            </p>
            <p className="text-[12px] font-medium">{label}</p>
          </div>
          {status === "pending" ? (
            <p className="mt-1 text-[11px] leading-relaxed text-muted">
              Waiting for Solana confirmation. Keep this tab open.
            </p>
          ) : null}
          {status === "success" && signature ? (
            <a
              href={explorerTx(signature)}
              target="_blank"
              rel="noreferrer"
              className="mt-1 inline-flex items-center gap-1 text-[10px] text-muted underline decoration-line-strong underline-offset-3 hover:text-ink hover:decoration-ink"
            >
              View signature <ExternalLink size={10} />
            </a>
          ) : null}
          {status === "error" ? (
            <div className="mt-1">
              <p className="text-[11px] leading-relaxed text-seal-ink">{error}</p>
              {raw ? (
                <details className="mt-1.5">
                  <summary className="cursor-pointer text-[10px] text-muted hover:text-ink">
                    Technical details
                  </summary>
                  <pre className="mt-1 max-h-28 overflow-auto whitespace-pre-wrap break-words bg-paper p-2 text-[9px] leading-relaxed text-muted">
                    {raw}
                  </pre>
                </details>
              ) : null}
            </div>
          ) : null}
        </div>
        <button
          type="button"
          onClick={reset}
          aria-label="Dismiss transaction receipt"
          className="text-muted transition-colors hover:text-ink"
        >
          <X size={13} />
        </button>
      </div>
    </div>
  );
}

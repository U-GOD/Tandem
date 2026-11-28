"use client";

import { AlertTriangle, Check, ExternalLink, X } from "lucide-react";
import { explorerTx } from "@/lib/constants";
import { useTransaction } from "@/app/transaction-provider";

export function TransactionReceipt() {
  const { status, label, signature, error, raw, reset } = useTransaction();
  if (status === "idle") return null;

  const tone =
    status === "success"
      ? "border-t-moss"
      : status === "error"
        ? "border-t-oxide"
        : "border-t-brass";

  return (
    <div
      role={status === "error" ? "alert" : "status"}
      aria-live="polite"
      className={`fixed bottom-4 left-4 z-[130] w-[min(420px,calc(100vw-32px))] rounded-sm border border-line bg-paper-2 border-t-2 ${tone} shadow-[0_24px_70px_rgba(23,22,20,0.18)] lg:left-[264px]`}
    >
      <div className="flex items-start gap-3 px-4 py-3">
        <div className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-line bg-paper">
          {status === "pending" ? (
            <span className="h-2.5 w-2.5 animate-spin rounded-full border border-ink border-t-transparent" />
          ) : status === "success" ? (
            <Check size={11} className="text-moss-ink" />
          ) : (
            <AlertTriangle size={11} className="text-oxide-ink" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[12px] font-medium">
            {status === "pending"
              ? `${label} pending`
              : status === "success"
                ? `${label} confirmed`
                : `${label} failed`}
          </p>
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
              className="mt-1 inline-flex items-center gap-1 text-[10px] text-oxide-ink underline decoration-oxide/30 underline-offset-3 hover:decoration-oxide"
            >
              View signature <ExternalLink size={10} />
            </a>
          ) : null}
          {status === "error" ? (
            <div className="mt-1">
              <p className="text-[11px] leading-relaxed text-oxide-ink">{error}</p>
              {raw ? (
                <details className="mt-1.5">
                  <summary className="cursor-pointer text-[10px] text-muted hover:text-ink">
                    Technical details
                  </summary>
                  <pre className="mt-1 max-h-28 overflow-auto whitespace-pre-wrap break-words rounded-xs bg-paper p-2 text-[9px] leading-relaxed text-muted">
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

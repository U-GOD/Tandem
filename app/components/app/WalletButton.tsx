"use client";

import { useState } from "react";
import { ChevronDown, LogOut, Wallet, X } from "lucide-react";
import clsx from "clsx";
import { useSolana } from "@/app/providers";
import { shortAddress } from "@/lib/format";
import { buttonClasses } from "@/components/ui/Button";

export function WalletButton() {
  const {
    mode,
    setMode,
    address,
    wallets,
    connect,
    disconnect,
    isConnecting,
    demoAvailable,
    demoIdentities,
    demoRole,
    setDemoRole,
    status,
  } = useSolana();
  const [open, setOpen] = useState(false);

  if (mode === "demo") {
    return (
      <div className="flex items-center gap-2">
        <div className="relative">
          <select
            value={demoRole ?? ""}
            onChange={(event) => setDemoRole(event.target.value)}
            className="h-9 appearance-none rounded-sm border border-line-strong bg-paper-2 pl-3 pr-8 text-[12px] font-medium text-ink focus-ring"
            aria-label="Demo identity"
            data-testid="demo-role"
          >
            {demoIdentities.map((identity) => (
              <option key={identity.role} value={identity.role}>
                {identity.name} · {shortAddress(identity.address, 3)}
              </option>
            ))}
          </select>
          <ChevronDown
            size={13}
            className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-muted"
          />
        </div>
        <button
          type="button"
          onClick={() => setMode("wallet")}
          className={buttonClasses("secondary", "sm")}
          title="Switch to wallet"
          data-testid="switch-wallet"
        >
          <Wallet size={13} />
          <span className="hidden sm:inline">Wallet</span>
        </button>
      </div>
    );
  }

  if (address) {
    return (
      <div className="relative">
        <button
          type="button"
          onClick={() => setOpen((current) => !current)}
          className={buttonClasses("secondary", "sm")}
          data-testid="wallet-button"
        >
          <span className="h-1.5 w-1.5 rounded-full bg-olive" />
          <span className="font-mono text-[11px]">
            {shortAddress(address, 4)}
          </span>
          <ChevronDown size={12} />
        </button>
        {open ? (
          <div className="absolute right-0 z-50 mt-2 w-56 rounded-md border border-line bg-paper-2 p-2 shadow-[0_18px_60px_rgba(23,21,18,0.12)]">
            <p className="px-2 py-1.5 font-mono text-[9px] uppercase tracking-[0.12em] text-muted">
              Connected wallet
            </p>
            <p className="truncate px-2 pb-2 font-mono text-[11px]">{address}</p>
            {demoAvailable ? (
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  setMode("demo");
                }}
                className="flex w-full items-center gap-2 rounded-sm px-2 py-2 text-left text-[12px] text-ink-2 hover:bg-sand-2"
                data-testid="demo-mode"
              >
                <Wallet size={13} /> Use demo identities
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                disconnect();
              }}
              className="flex w-full items-center gap-2 rounded-sm px-2 py-2 text-left text-[12px] text-ink-2 hover:bg-sand-2"
            >
              <LogOut size={13} /> Disconnect
            </button>
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        className={buttonClasses("primary", "sm")}
        disabled={isConnecting}
        data-testid="wallet-button"
      >
        <Wallet size={13} />
        {isConnecting || status === "connecting" ? "Connecting…" : "Connect"}
      </button>
      {open ? (
        <div className="absolute right-0 z-50 mt-2 w-64 rounded-md border border-line bg-paper-2 p-2 shadow-[0_18px_60px_rgba(23,21,18,0.12)]">
          <div className="flex items-center justify-between px-2 py-1.5">
            <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted">
              Solana wallets
            </p>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close"
              className="text-muted hover:text-ink"
            >
              <X size={13} />
            </button>
          </div>
          {wallets.length === 0 ? (
            <div className="px-2 pb-2">
              <p className="text-[12px] leading-relaxed text-muted">
                No Solana wallet detected. Install Phantom or Solflare, then
                reload.
              </p>
              <a
                href="https://phantom.com/download"
                target="_blank"
                rel="noreferrer"
                className="mt-2 inline-block text-[12px] text-terracotta underline underline-offset-2"
              >
                Get Phantom
              </a>
            </div>
          ) : (
            wallets.map((wallet: any) => (
              <button
                key={wallet.name}
                type="button"
                onClick={() => {
                  connect(wallet);
                  setOpen(false);
                }}
                className="flex w-full items-center gap-2 rounded-sm px-2 py-2 text-left text-[12px] text-ink-2 hover:bg-sand-2"
              >
                {wallet.icon ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={wallet.icon}
                    alt=""
                    className="h-5 w-5 rounded-[4px]"
                  />
                ) : (
                  <Wallet size={15} />
                )}
                {wallet.name}
              </button>
            ))
          )}
          {demoAvailable ? (
            <>
              <div className="my-2 h-px bg-line" />
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  setMode("demo");
                }}
                className={clsx(
                  "flex w-full items-center gap-2 rounded-sm px-2 py-2 text-left text-[12px] text-ink-2 hover:bg-sand-2",
                )}
                data-testid="demo-mode"
              >
                <Wallet size={13} /> Use devnet demo identities
              </button>
            </>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

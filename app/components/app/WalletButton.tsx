"use client";

import { useState } from "react";
import { Check, ChevronDown, LogOut, Wallet, X } from "lucide-react";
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
  const close = () => setOpen(false);

  const popover = (content: React.ReactNode) =>
    open ? (
      <>
        <button
          type="button"
          aria-label="Close wallet menu"
          onClick={close}
          className="fixed inset-0 z-40 cursor-default"
        />
        <div className="absolute right-0 z-50 mt-2 w-[276px] rounded-sm border border-line bg-paper-2 p-2 shadow-[0_18px_50px_rgba(23,22,20,0.16)]">
          {content}
        </div>
      </>
    ) : null;

  if (mode === "demo") {
    const active = demoIdentities.find((identity) => identity.role === demoRole);
    return (
      <div className="relative">
        <button
          type="button"
          onClick={() => setOpen((current) => !current)}
          className="inline-flex h-8 items-center gap-2 rounded-xs border border-line-strong bg-paper px-2 text-[11px] font-medium transition-colors hover:border-ink focus-ring"
          data-testid="wallet-button"
        >
          <span className="h-1.5 w-1.5 rounded-full bg-moss" />
          <span className="max-w-[110px] truncate">
            {active?.name ?? "Demo"}
          </span>
          <span className="hidden font-mono text-[9px] text-muted sm:inline">
            demo
          </span>
          <ChevronDown size={11} className="text-muted" />
        </button>
        {popover(
          <>
            <div className="flex items-center justify-between px-2 py-1.5">
              <p className="eyebrow">Demo identities</p>
              <button
                type="button"
                onClick={close}
                aria-label="Close"
                className="text-muted hover:text-ink"
              >
                <X size={12} />
              </button>
            </div>
            <div className="space-y-0.5">
              {demoIdentities.map((identity) => (
                <button
                  key={identity.role}
                  type="button"
                  onClick={() => {
                    setDemoRole(identity.role);
                    close();
                  }}
                  className="flex w-full items-center justify-between gap-2 rounded-xs px-2 py-2 text-left text-[12px] text-ink-2 transition-colors hover:bg-sand-2"
                  data-testid={`demo-role-${identity.role}`}
                >
                  <span>
                    <span className="block font-medium text-ink">
                      {identity.name}
                    </span>
                    <span className="font-mono text-[9px] text-muted">
                      {shortAddress(identity.address, 5)}
                    </span>
                  </span>
                  {identity.role === demoRole ? (
                    <Check size={12} className="text-moss-ink" />
                  ) : null}
                </button>
              ))}
            </div>
            <div className="my-2 h-px bg-line" />
            <button
              type="button"
              onClick={() => {
                setMode("wallet");
                close();
              }}
              className="flex w-full items-center gap-2 rounded-xs px-2 py-2 text-left text-[11px] text-ink-2 transition-colors hover:bg-sand-2"
            >
              <Wallet size={12} /> Switch to wallet
            </button>
          </>
        )}
      </div>
    );
  }

  if (address) {
    return (
      <div className="relative">
        <button
          type="button"
          onClick={() => setOpen((current) => !current)}
          className="inline-flex h-8 items-center gap-2 rounded-xs border border-line-strong bg-paper px-2 text-[11px] font-medium transition-colors hover:border-ink focus-ring"
          data-testid="wallet-button"
        >
          <span className="h-1.5 w-1.5 rounded-full bg-moss" />
          <span className="font-mono text-[10px]">
            {shortAddress(address, 4)}
          </span>
          <ChevronDown size={11} className="text-muted" />
        </button>
        {popover(
          <>
            <div className="flex items-center justify-between px-2 py-1.5">
              <p className="eyebrow">Connected wallet</p>
              <button
                type="button"
                onClick={close}
                aria-label="Close"
                className="text-muted hover:text-ink"
              >
                <X size={12} />
              </button>
            </div>
            <p className="truncate px-2 pb-2 font-mono text-[10px] text-muted">
              {address}
            </p>
            {demoAvailable ? (
              <button
                type="button"
                onClick={() => {
                  setMode("demo");
                  close();
                }}
                className="flex w-full items-center gap-2 rounded-xs px-2 py-2 text-left text-[11px] text-ink-2 transition-colors hover:bg-sand-2"
                data-testid="demo-mode"
              >
                <Wallet size={12} /> Use demo identities
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => {
                disconnect();
                close();
              }}
              className="flex w-full items-center gap-2 rounded-xs px-2 py-2 text-left text-[11px] text-ink-2 transition-colors hover:bg-sand-2"
            >
              <LogOut size={12} /> Disconnect
            </button>
          </>
        )}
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
        <Wallet size={12} />
        {isConnecting || status === "connecting" ? "Connecting" : "Connect"}
      </button>
      {popover(
        <>
          <div className="flex items-center justify-between px-2 py-1.5">
            <p className="eyebrow">Solana wallets</p>
            <button
              type="button"
              onClick={close}
              aria-label="Close"
              className="text-muted hover:text-ink"
            >
              <X size={12} />
            </button>
          </div>
          {wallets.length === 0 ? (
            <div className="px-2 pb-2">
              <p className="text-[11px] leading-relaxed text-muted">
                No Solana wallet detected. Install Phantom or Solflare, then
                reload.
              </p>
              <a
                href="https://phantom.com/download"
                target="_blank"
                rel="noreferrer"
                className="mt-2 inline-block text-[11px] text-oxide-ink underline decoration-oxide/30 underline-offset-3"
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
                  close();
                }}
                className="flex w-full items-center gap-2 rounded-xs px-2 py-2 text-left text-[11px] text-ink-2 transition-colors hover:bg-sand-2"
              >
                {wallet.icon ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={wallet.icon} alt="" className="h-4 w-4 rounded-xs" />
                ) : (
                  <Wallet size={13} />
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
                  setMode("demo");
                  close();
                }}
                className="flex w-full items-center gap-2 rounded-xs px-2 py-2 text-left text-[11px] text-ink-2 transition-colors hover:bg-sand-2"
                data-testid="demo-mode"
              >
                <Wallet size={12} /> Use devnet demo identities
              </button>
            </>
          ) : null}
        </>
      )}
    </div>
  );
}

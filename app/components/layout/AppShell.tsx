"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { X } from "lucide-react";
import type { ReactNode } from "react";
import { useSolana } from "@/app/providers";
import { useProgramData } from "@/lib/hooks/useProgramData";
import { TopBar } from "@/components/layout/TopBar";
import { RegistryRail } from "@/components/layout/RegistryRail";
import { TransactionReceipt } from "@/components/ui/TransactionReceipt";

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { mode, demoRole, setMode, demoIdentities } = useSolana();
  const { accounts } = useProgramData();
  const [registryOpen, setRegistryOpen] = useState(false);

  const assetAddress = pathname.startsWith("/app/asset/")
    ? pathname.split("/")[3]
    : null;
  const asset = assetAddress
    ? accounts.find(
        (account) =>
          account.kind === "Asset" && account.address === assetAddress,
      )
    : null;

  const breadcrumb = (
    <span className="flex min-w-0 items-center gap-1.5">
      <Link href="/app" className="transition-colors hover:text-ink">
        Registry
      </Link>
      <span className="text-line-strong">/</span>
      <span className="truncate text-ink-2">
        {asset?.kind === "Asset"
          ? asset.data.name
          : pathname === "/app/create"
            ? "New tandem"
            : pathname === "/app/activity"
              ? "Activity"
              : "All tandems"}
      </span>
    </span>
  );

  const demoName =
    demoIdentities.find((identity) => identity.role === demoRole)?.name ??
    demoRole;

  return (
    <div className="min-h-screen bg-paper">
      <TopBar
        breadcrumb={breadcrumb}
        onOpenRegistry={() => setRegistryOpen(true)}
      />

      {mode === "demo" ? (
        <div className="border-b border-line bg-paper-2">
          <div className="mx-auto flex h-7 max-w-[1560px] items-center justify-between gap-3 px-4 sm:px-6">
            <p className="truncate text-[9px] uppercase tracking-[0.08em] text-muted">
              Demo identities active
              <span className="mx-1.5 text-line-strong">/</span>
              Signing as <span className="text-ink-2">{demoName}</span>
            </p>
            <button
              type="button"
              onClick={() => setMode("wallet")}
              className="shrink-0 text-[9px] uppercase tracking-[0.08em] text-muted underline decoration-line-strong underline-offset-3 hover:text-ink hover:decoration-ink"
            >
              Use wallet
            </button>
          </div>
        </div>
      ) : null}

      <div className="mx-auto flex max-w-[1560px]">
        <aside className="sticky top-14 hidden h-[calc(100vh-56px)] w-[248px] shrink-0 border-r border-line lg:block">
          <RegistryRail />
        </aside>
        <main className="min-w-0 flex-1 px-4 py-5 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>

      {registryOpen ? (
        <div className="fixed inset-0 z-[110] lg:hidden">
          <button
            type="button"
            aria-label="Close registry"
            onClick={() => setRegistryOpen(false)}
            className="absolute inset-0 bg-ink/40"
          />
          <div className="absolute inset-y-0 left-0 w-[300px] max-w-[86vw] animate-rise border-r border-line bg-paper-2 shadow-[24px_0_60px_rgba(23,22,20,0.14)]">
            <button
              type="button"
              onClick={() => setRegistryOpen(false)}
              aria-label="Close registry"
              className="absolute right-3 top-3 z-10 flex h-7 w-7 items-center justify-center rounded-xs border border-line-strong bg-paper-2 text-muted hover:text-ink"
            >
              <X size={13} />
            </button>
            <RegistryRail onNavigate={() => setRegistryOpen(false)} />
          </div>
        </div>
      ) : null}

      <TransactionReceipt />
    </div>
  );
}

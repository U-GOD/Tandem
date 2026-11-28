"use client";

import Link from "next/link";
import { Menu } from "lucide-react";
import type { ReactNode } from "react";
import { Wordmark } from "@/components/brand/Wordmark";
import { WalletButton } from "@/components/app/WalletButton";
import { CLUSTER } from "@/lib/constants";

export function TopBar({
  breadcrumb,
  onOpenRegistry,
}: {
  breadcrumb?: ReactNode;
  onOpenRegistry?: () => void;
}) {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-paper/95 backdrop-blur-[1px]">
      <div className="mx-auto flex h-14 max-w-[1560px] items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          {onOpenRegistry ? (
            <button
              type="button"
              onClick={onOpenRegistry}
              className="flex h-8 w-8 items-center justify-center rounded-xs border border-line-strong text-ink-2 transition-colors hover:border-ink hover:text-ink focus-ring lg:hidden"
              aria-label="Open registry"
            >
              <Menu size={14} />
            </button>
          ) : null}
          <Link href="/app" className="shrink-0 focus-ring rounded-xs" aria-label="Tandem registry">
            <Wordmark />
          </Link>
          <span className="hidden h-4 w-px bg-line lg:block" />
          <div className="hidden min-w-0 items-center gap-2 text-[11px] text-muted lg:flex">
            {breadcrumb ?? <span>Registry</span>}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <span className="hidden items-center gap-1.5 sm:inline-flex">
            <span className="h-1.5 w-1.5 rounded-full bg-moss" />
            <span className="font-mono text-[9px] uppercase tracking-[0.08em] text-muted">
              {CLUSTER}
            </span>
          </span>
          <WalletButton />
        </div>
      </div>
    </header>
  );
}

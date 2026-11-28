"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  ArrowUpRight,
  LayoutDashboard,
  Plus,
  Shield,
} from "lucide-react";
import clsx from "clsx";
import type { ReactNode } from "react";
import { Wordmark } from "@/components/brand/Wordmark";
import { WalletButton } from "@/components/app/WalletButton";
import { useSolana } from "@/app/providers";
import { CLUSTER, PROGRAM_ID } from "@/lib/constants";
import { shortAddress } from "@/lib/format";
import { buttonClasses } from "@/components/ui/Button";

const navItems = [
  { href: "/app", label: "Overview", icon: LayoutDashboard },
  { href: "/app/create", label: "Start a tandem", icon: Plus },
  { href: "/app/activity", label: "Activity", icon: Activity },
];

function NavLink({
  href,
  label,
  icon: Icon,
  mobile = false,
}: {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  mobile?: boolean;
}) {
  const pathname = usePathname();
  const active =
    href === "/app" ? pathname === "/app" : pathname.startsWith(href);
  if (mobile) {
    return (
      <Link
        href={href}
        className={clsx(
          "flex flex-1 flex-col items-center gap-1 py-2 text-[9px] font-mono uppercase tracking-[0.1em]",
          active ? "text-ink" : "text-muted",
        )}
      >
        <Icon size={17} strokeWidth={active ? 2 : 1.6} />
        {label.split(" ")[0]}
      </Link>
    );
  }
  return (
    <Link
      href={href}
      className={clsx(
        "flex items-center gap-2.5 rounded-sm px-3 py-2 text-[13px] transition-colors",
        active
          ? "bg-sand-2 font-medium text-ink"
          : "text-ink-2 hover:bg-sand-2/60 hover:text-ink",
      )}
    >
      <Icon size={15} strokeWidth={active ? 1.9 : 1.6} />
      {label}
    </Link>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { mode, address, demoRole } = useSolana();

  return (
    <div className="min-h-screen bg-paper">
      <div className="mx-auto flex max-w-[1440px]">
        <aside className="sticky top-0 hidden h-screen w-[240px] shrink-0 flex-col border-r border-line bg-paper-2 px-4 py-5 lg:flex">
          <Link href="/" className="focus-ring rounded-sm px-1" aria-label="Tandem home">
            <Wordmark />
          </Link>
          <Link
            href="/app/create"
            className={buttonClasses("primary", "md", "mt-6 w-full")}
          >
            <Plus size={14} /> Start a tandem
          </Link>
          <nav className="mt-6 flex flex-col gap-1">
            {navItems.map((item) => (
              <NavLink key={item.href} {...item} />
            ))}
          </nav>
          <div className="mt-auto space-y-3">
            <div className="rounded-md border border-line bg-paper p-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted">
                  Network
                </span>
                <span className="inline-flex items-center gap-1.5 font-mono text-[10px] capitalize">
                  <span className="h-1.5 w-1.5 rounded-full bg-olive" />
                  {CLUSTER}
                </span>
              </div>
              <div className="mt-2 flex items-center justify-between">
                <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted">
                  Program
                </span>
                <a
                  href={`https://explorer.solana.com/address/${PROGRAM_ID}?cluster=devnet`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-mono text-[10px] text-ink-2 hover:text-ink"
                >
                  {shortAddress(PROGRAM_ID, 4)}
                  <ArrowUpRight size={10} />
                </a>
              </div>
            </div>
            <p className="px-1 font-mono text-[9px] leading-relaxed text-muted">
              Devnet prototype.
              <br />
              Not audited. No real funds.
            </p>
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          <header className="sticky top-0 z-40 border-b border-line bg-paper/95 backdrop-blur-[2px]">
            <div className="flex h-14 items-center justify-between px-4 sm:px-6 lg:px-8">
              <div className="flex items-center gap-3">
                <Link href="/" className="lg:hidden" aria-label="Tandem home">
                  <Wordmark />
                </Link>
                <div className="hidden items-center gap-2 lg:flex">
                  <Shield size={13} className="text-muted" />
                  <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted">
                    {mode === "demo"
                      ? `Demo · ${demoRole ?? "identity"}`
                      : address
                        ? "Wallet connected"
                        : "Not connected"}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="hidden rounded-full border border-line-strong bg-paper-2 px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.12em] text-ink-2 sm:inline-flex">
                  {CLUSTER}
                </span>
                <WalletButton />
              </div>
            </div>
          </header>

          {mode === "demo" ? (
            <div className="border-b border-terracotta/20 bg-terracotta/[0.06] px-4 py-2 sm:px-6 lg:px-8">
              <p className="mx-auto max-w-[1120px] font-mono text-[10px] leading-relaxed text-terracotta">
                Devnet demo identities are active. Switch roles in the top
                right to sign as each co-owner. These keys are for devnet only.
              </p>
            </div>
          ) : null}

          <main className="mx-auto max-w-[1120px] px-4 pb-24 pt-6 sm:px-6 lg:px-8 lg:pb-12 lg:pt-8">
            {children}
          </main>
        </div>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-50 flex border-t border-line bg-paper-2 lg:hidden">
        {navItems.map((item) => (
          <NavLink key={item.href} {...item} mobile />
        ))}
      </nav>
    </div>
  );
}

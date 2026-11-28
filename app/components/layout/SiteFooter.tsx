import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Wordmark } from "@/components/brand/Wordmark";
import { PROGRAM_ID } from "@/lib/constants";
import { shortAddress } from "@/lib/format";

export function SiteFooter() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto grid max-w-[1240px] gap-8 px-5 py-10 sm:px-8 md:grid-cols-[1.2fr_1fr_1fr]">
        <div>
          <Wordmark />
          <p className="mt-3 max-w-[280px] text-[11px] leading-relaxed text-muted">
            A working registry for the things people own together. Title,
            cap table, maintenance, and a fair exit.
          </p>
        </div>
        <div className="text-[11px]">
          <p className="eyebrow mb-2">Product</p>
          <div className="flex flex-col gap-1.5 text-ink-2">
            <Link href="/app" className="transition-colors hover:text-ink">
              Registry
            </Link>
            <Link href="/app/create" className="transition-colors hover:text-ink">
              Register an asset
            </Link>
            <a href="#mechanism" className="transition-colors hover:text-ink">
              Exit mechanism
            </a>
            <a
              href="https://github.com/U-GOD/Tandem"
              target="_blank"
              rel="noreferrer"
              className="transition-colors hover:text-ink"
            >
              GitHub
            </a>
          </div>
        </div>
        <div className="text-[11px]">
          <p className="eyebrow mb-2">Program</p>
          <div className="flex flex-col gap-1.5 text-ink-2">
            <a
              href={`https://explorer.solana.com/address/${PROGRAM_ID}?cluster=devnet`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-mono text-[10px] text-muted transition-colors hover:text-ink"
            >
              {shortAddress(PROGRAM_ID, 5)}
              <ArrowUpRight size={10} />
            </a>
            <span className="font-mono text-[10px] text-muted">Devnet only</span>
            <span className="font-mono text-[10px] text-muted">
              Not audited. No real funds.
            </span>
          </div>
        </div>
      </div>
      <div className="border-t border-line">
        <div className="mx-auto flex max-w-[1240px] flex-col gap-1 px-5 py-3 font-mono text-[9px] uppercase tracking-[0.07em] text-muted sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <span>2026 Tandem</span>
          <span>Photo: Unsplash</span>
        </div>
      </div>
    </footer>
  );
}

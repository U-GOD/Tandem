import Link from "next/link";
import { Wordmark } from "@/components/brand/Wordmark";
import { PROGRAM_ID } from "@/lib/constants";
import { shortAddress } from "@/lib/format";

export function SiteFooter() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto grid max-w-[1240px] gap-10 px-5 py-12 sm:px-8 md:grid-cols-[1.2fr_1fr_1fr]">
        <div>
          <Wordmark />
          <p className="mt-4 max-w-[300px] text-[13px] leading-relaxed text-muted">
            The exit layer for co-ownership. Own things together, and leave
            without the drama.
          </p>
        </div>
        <div className="text-[13px]">
          <p className="eyebrow mb-3">Product</p>
          <div className="flex flex-col gap-2 text-ink-2">
            <Link href="/app">Open app</Link>
            <Link href="/app/create">Start a tandem</Link>
            <a href="#mechanism">How exits work</a>
            <a href="#protocol">Protocol</a>
          </div>
        </div>
        <div className="text-[13px]">
          <p className="eyebrow mb-3">Prototype</p>
          <div className="flex flex-col gap-2 text-ink-2">
            <span className="font-mono text-[11px] text-muted">
              Program {shortAddress(PROGRAM_ID, 5)}
            </span>
            <span className="font-mono text-[11px] text-muted">Devnet only</span>
            <span className="font-mono text-[11px] text-muted">
              Not audited · No real funds
            </span>
          </div>
        </div>
      </div>
      <div className="border-t border-line">
        <div className="mx-auto flex max-w-[1240px] flex-col gap-2 px-5 py-4 text-[10px] font-mono uppercase tracking-[0.12em] text-muted sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <span>© 2026 Tandem</span>
          <span>
            Photo: Unsplash · Built on Solana · Devnet prototype
          </span>
        </div>
      </div>
    </footer>
  );
}

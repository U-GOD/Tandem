import Link from "next/link";
import { Wordmark } from "@/components/brand/Wordmark";
import { buttonClasses } from "@/components/ui/Button";

const repo = "https://github.com/U-GOD/Tandem";

export function SiteHeader() {
  return (
    <header className="border-b border-line">
      <div className="mx-auto flex h-14 max-w-[1240px] items-center justify-between gap-4 px-5 sm:px-8">
        <Link href="/" aria-label="Tandem home" className="focus-ring rounded-xs">
          <Wordmark />
        </Link>
        <nav className="hidden items-center gap-6 text-[11px] text-ink-2 md:flex">
          <a href="#mechanism" className="transition-colors hover:text-ink">
            Mechanism
          </a>
          <a href="#protocol" className="transition-colors hover:text-ink">
            Protocol
          </a>
          <a
            href={repo}
            target="_blank"
            rel="noreferrer"
            className="transition-colors hover:text-ink"
          >
            GitHub
          </a>
        </nav>
        <div className="flex items-center gap-3">
          <span className="hidden font-mono text-[9px] uppercase tracking-[0.08em] text-muted sm:inline">
            Devnet
          </span>
          <Link href="/app" className={buttonClasses("primary", "sm")}>
            Open registry
          </Link>
        </div>
      </div>
    </header>
  );
}

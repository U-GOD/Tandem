import Link from "next/link";
import { Wordmark } from "@/components/brand/Wordmark";
import { buttonClasses } from "@/components/ui/Button";

export function SiteHeader() {
  return (
    <header className="border-b border-line">
      <div className="mx-auto flex h-16 max-w-[1240px] items-center justify-between px-5 sm:px-8">
        <Link href="/" aria-label="Tandem home" className="focus-ring rounded-sm">
          <Wordmark />
        </Link>
        <nav className="hidden items-center gap-7 text-[13px] text-ink-2 md:flex">
          <a href="#problem" className="transition-colors hover:text-ink">
            The problem
          </a>
          <a href="#how" className="transition-colors hover:text-ink">
            How it works
          </a>
          <a href="#mechanism" className="transition-colors hover:text-ink">
            The exit
          </a>
          <a href="#protocol" className="transition-colors hover:text-ink">
            Protocol
          </a>
        </nav>
        <div className="flex items-center gap-3">
          <a
            href="https://github.com"
            target="_blank"
            rel="noreferrer"
            className="hidden text-[12px] text-muted transition-colors hover:text-ink sm:block"
          >
            GitHub
          </a>
          <Link href="/app" className={buttonClasses("primary", "sm")}>
            Open app
          </Link>
        </div>
      </div>
    </header>
  );
}

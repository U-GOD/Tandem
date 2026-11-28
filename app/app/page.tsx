import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  CircleDollarSign,
  EyeOff,
  Gavel,
  KeyRound,
  Lock,
  ShieldCheck,
  Timer,
  Users,
} from "lucide-react";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { ShareRing } from "@/components/asset/ShareRing";
import { buttonClasses } from "@/components/ui/Button";
import { DEMO_ASSET, PAYMENT_SYMBOL, PROGRAM_ID } from "@/lib/constants";
import { shortAddress } from "@/lib/format";

const exampleMembers = [
  { label: "Alex", shareBps: 4000, color: "#b85438" },
  { label: "Sam", shareBps: 3000, color: "#65705a" },
  { label: "Riley", shareBps: 3000, color: "#171512" },
];

const problemCards = [
  {
    title: "Buying together is easy.",
    body: "A camper, a boat, a cabin, a piece of equipment. Split the price, split the weekends, and get on with it.",
  },
  {
    title: "Exiting is not.",
    body: "One owner wants out. The title sits with one person, the money lives in a group chat, and everyone has a different idea of what the share is worth.",
  },
  {
    title: "So the asset sits.",
    body: "Nobody wants to force a sale. Nobody wants to be the first to name a number. The thing you bought together becomes the thing you cannot leave.",
  },
];

const steps = [
  {
    number: "01",
    title: "Create the tandem",
    body: "Name the asset, state its value, and mint a title NFT into the program vault. The cap table starts at 100%.",
    icon: KeyRound,
  },
  {
    number: "02",
    title: "Invite co-owners",
    body: "Each co-owner buys a share in devUSDC. The program records the cap table and holds the maintenance fund.",
    icon: Users,
  },
  {
    number: "03",
    title: "Exit on your terms",
    body: "Any owner can request a buyout at a reserve price. The others submit sealed bids. The highest bid wins, atomically.",
    icon: Gavel,
  },
];

const mechanism = [
  {
    label: "Request",
    detail: "The exiting owner sets a reserve and locks their share.",
    icon: Lock,
  },
  {
    label: "Commit",
    detail: "Other owners submit a sealed bid. The amount is hidden and the USDC is escrowed.",
    icon: EyeOff,
  },
  {
    label: "Reveal",
    detail: "After the commit window, bids are revealed and verified against the commitment hash.",
    icon: Timer,
  },
  {
    label: "Settle",
    detail: "The highest bid pays the seller, the share transfers, and the cap table updates in one transaction.",
    icon: CircleDollarSign,
  },
];

const protocolCards = [
  {
    title: "The title never leaves the vault",
    body: "The asset's title NFT is owned by the Asset PDA. No single co-owner can move it, sell it, or use it as collateral.",
    icon: ShieldCheck,
  },
  {
    title: "Bids are sealed until reveal",
    body: "Commit-reveal prevents front-running and last-second sniping. The highest revealed bid is recorded on-chain.",
    icon: EyeOff,
  },
  {
    title: "Settlement is atomic",
    body: "Payment, fee, share transfer, and authority handover happen in a single Solana transaction. No escrow agent.",
    icon: Gavel,
  },
];

export default function Home() {
  const assetHref = DEMO_ASSET ? `/app/asset/${DEMO_ASSET}` : "/app";

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main>
        {/* Hero */}
        <section className="border-b border-line">
          <div className="mx-auto grid max-w-[1240px] gap-12 px-5 py-14 sm:px-8 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-16 lg:py-20">
            <div className="animate-rise">
              <div className="mb-7 flex items-center gap-3">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-line-strong bg-paper-2 px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.12em] text-ink-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-olive" />
                  Co-ownership, resolved
                </span>
                <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted">
                  Built on Solana
                </span>
              </div>
              <h1 className="font-display text-[clamp(3.2rem,7.2vw,6.4rem)] font-[450] leading-[0.91] tracking-[-0.045em]">
                Own things
                <br />
                together.
                <br />
                <span className="italic text-terracotta">Exit</span> without
                <br />
                the drama.
              </h1>
              <p className="mt-7 max-w-[430px] text-[15px] leading-[1.65] text-ink-2">
                Tandem is the co-ownership protocol for the things friends and
                families buy together. A neutral cap table, a program-held
                title, and a fair exit that does not require unanimous consent.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link href={assetHref} className={buttonClasses("primary", "lg")}>
                  {DEMO_ASSET ? "View the live tandem" : "Open the app"}
                  <ArrowRight size={15} strokeWidth={1.8} />
                </Link>
                <a href="#mechanism" className={buttonClasses("secondary", "lg")}>
                  How an exit works
                </a>
              </div>
              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 font-mono text-[10px] uppercase tracking-[0.1em] text-muted">
                <span className="inline-flex items-center gap-1.5">
                  <Check size={12} strokeWidth={1.8} /> Real devnet program
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Check size={12} strokeWidth={1.8} /> Sealed-bid buyouts
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Check size={12} strokeWidth={1.8} /> No custodian
                </span>
              </div>
            </div>

            <div className="relative animate-rise [animation-delay:120ms]">
              <div className="relative overflow-hidden rounded-md border border-line bg-sand">
                <Image
                  src="/photo-1523987355523-c7b5b0dd90a7.jpg"
                  alt="A silver vintage trailer parked in a field at dusk"
                  width={1600}
                  height={1068}
                  priority
                  className="h-[420px] w-full object-cover sm:h-[520px]"
                />
                <div className="absolute inset-x-0 top-0 flex items-start justify-between p-4">
                  <span className="rounded-full border border-white/30 bg-black/35 px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.12em] text-white backdrop-blur-[2px]">
                    Illustrative asset
                  </span>
                  <span className="rounded-full border border-white/30 bg-black/35 px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.12em] text-white backdrop-blur-[2px]">
                    3 owners
                  </span>
                </div>
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 via-black/25 to-transparent p-5 pt-16 text-white">
                  <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-white/65">
                    Tandem #001 · Camper
                  </p>
                  <div className="mt-1 flex items-end justify-between gap-4">
                    <div>
                      <h2 className="font-display text-[26px] leading-tight tracking-[-0.03em]">
                        1976 Airstream
                        <br />
                        Trade Wind
                      </h2>
                      <p className="mt-1 font-mono text-[10px] text-white/70">
                        3,000 {PAYMENT_SYMBOL} stated value
                      </p>
                    </div>
                    <div className="rounded-md border border-white/20 bg-white/10 p-2 backdrop-blur-[3px]">
                      <ShareRing
                        members={exampleMembers}
                        size={92}
                        stroke={8}
                        centerValue="100%"
                        centerLabel=""
                      />
                    </div>
                  </div>
                </div>
              </div>
              <div className="absolute -bottom-5 -left-4 hidden rounded-md border border-line bg-paper-2 p-3 shadow-[0_16px_50px_rgba(23,21,18,0.10)] sm:block">
                <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted">
                  Exit mechanism
                </p>
                <p className="mt-1 text-[12px] font-medium">
                  Sealed-bid buyout · 1% protocol fee
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Problem */}
        <section id="problem" className="border-b border-line">
          <div className="mx-auto max-w-[1240px] px-5 py-16 sm:px-8 lg:py-20">
            <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
              <div>
                <p className="eyebrow">The exit problem</p>
                <h2 className="mt-3 font-display text-[clamp(2rem,3.6vw,3.2rem)] leading-[1.02] tracking-[-0.035em]">
                  Co-ownership is
                  <br />
                  easy to start.
                  <br />
                  <span className="italic text-terracotta">
                    Hard to leave.
                  </span>
                </h2>
              </div>
              <div className="grid gap-px overflow-hidden rounded-md border border-line bg-line md:grid-cols-3">
                {problemCards.map((card, index) => (
                  <div key={card.title} className="bg-paper-2 p-5 sm:p-6">
                    <span className="font-mono text-[10px] text-muted">
                      0{index + 1}
                    </span>
                    <h3 className="mt-6 text-[15px] font-semibold leading-snug tracking-[-0.02em]">
                      {card.title}
                    </h3>
                    <p className="mt-2.5 text-[13px] leading-relaxed text-muted">
                      {card.body}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how" className="border-b border-line bg-paper-2">
          <div className="mx-auto max-w-[1240px] px-5 py-16 sm:px-8 lg:py-20">
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
              <div>
                <p className="eyebrow">How it works</p>
                <h2 className="mt-3 max-w-[560px] font-display text-[clamp(2rem,3.6vw,3.2rem)] leading-[1.02] tracking-[-0.035em]">
                  Three steps to a
                  <br />
                  cleaner shared asset.
                </h2>
              </div>
              <p className="max-w-[300px] text-[13px] leading-relaxed text-muted">
                The program does the bookkeeping, holds the title, and enforces
                the exit. Your group brings the asset and the trust.
              </p>
            </div>
            <div className="mt-10 grid gap-px overflow-hidden rounded-md border border-line bg-line md:grid-cols-3">
              {steps.map((step) => {
                const Icon = step.icon;
                return (
                  <div key={step.number} className="bg-paper p-6 sm:p-7">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[10px] text-muted">
                        {step.number}
                      </span>
                      <Icon size={16} strokeWidth={1.5} className="text-olive" />
                    </div>
                    <h3 className="mt-7 font-display text-[24px] leading-tight tracking-[-0.03em]">
                      {step.title}
                    </h3>
                    <p className="mt-2.5 text-[13px] leading-relaxed text-muted">
                      {step.body}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Mechanism */}
        <section id="mechanism" className="border-b border-line">
          <div className="mx-auto grid max-w-[1240px] gap-12 px-5 py-16 sm:px-8 lg:grid-cols-[0.95fr_1.05fr] lg:items-center lg:py-20">
            <div>
              <p className="eyebrow">The exit</p>
              <h2 className="mt-3 max-w-[520px] font-display text-[clamp(2rem,3.8vw,3.4rem)] leading-[1.01] tracking-[-0.035em]">
                A fair price,
                <br />
                discovered by the
                <br />
                <span className="italic text-terracotta">people who stay.</span>
              </h2>
              <p className="mt-5 max-w-[430px] text-[14px] leading-relaxed text-ink-2">
                The seller sets a reserve. The remaining owners bid privately.
                Nobody sees the other bids until the commit window closes, so
                nobody can snipe the auction or lowball the seller in public.
              </p>
              <div className="mt-7 rounded-md border border-line bg-paper-2 p-4">
                <div className="flex items-center justify-between gap-3">
                  <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted">
                    Example settlement
                  </span>
                  <span className="font-mono text-[9px] text-muted">
                    1% fee
                  </span>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-3 text-center">
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-muted">
                      Reserve
                    </p>
                    <p className="mt-1 font-mono text-[17px]">1,100</p>
                  </div>
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-muted">
                      Winning bid
                    </p>
                    <p className="mt-1 font-mono text-[17px]">1,400</p>
                  </div>
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-muted">
                      Seller receives
                    </p>
                    <p className="mt-1 font-mono text-[17px] text-terracotta">
                      1,386
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-md border border-line bg-paper-2">
              <div className="flex items-center justify-between border-b border-line px-5 py-3">
                <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted">
                  Buyout lifecycle
                </span>
                <span className="inline-flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.1em] text-olive">
                  <span className="h-1.5 w-1.5 rounded-full bg-olive" />
                  On-chain
                </span>
              </div>
              <div className="divide-y divide-line">
                {mechanism.map((item, index) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.label}
                      className="grid grid-cols-[32px_1fr_auto] items-start gap-3 px-5 py-4"
                    >
                      <div className="flex h-8 w-8 items-center justify-center rounded-full border border-line bg-paper">
                        <Icon size={14} strokeWidth={1.6} />
                      </div>
                      <div>
                        <p className="text-[13px] font-semibold tracking-[-0.01em]">
                          {item.label}
                        </p>
                        <p className="mt-1 max-w-[330px] text-[12px] leading-relaxed text-muted">
                          {item.detail}
                        </p>
                      </div>
                      <span className="font-mono text-[10px] text-muted">
                        0{index + 1}
                      </span>
                    </div>
                  );
                })}
              </div>
              <div className="border-t border-line bg-sand-2 px-5 py-3">
                <p className="font-mono text-[10px] leading-relaxed text-ink-2">
                  seller exits → shares transfer → authority handover → funds
                  settle
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Protocol */}
        <section id="protocol" className="border-b border-line bg-paper-2">
          <div className="mx-auto max-w-[1240px] px-5 py-16 sm:px-8 lg:py-20">
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
              <div>
                <p className="eyebrow">The protocol</p>
                <h2 className="mt-3 max-w-[560px] font-display text-[clamp(2rem,3.6vw,3.2rem)] leading-[1.02] tracking-[-0.035em]">
                  A Solana program,
                  <br />
                  not a custodian.
                </h2>
              </div>
              <a
                href={`https://explorer.solana.com/address/${PROGRAM_ID}?cluster=devnet`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.1em] text-muted transition-colors hover:text-ink"
              >
                Program {shortAddress(PROGRAM_ID, 5)}
                <ArrowUpRight size={12} />
              </a>
            </div>
            <div className="mt-10 grid gap-px overflow-hidden rounded-md border border-line bg-line md:grid-cols-3">
              {protocolCards.map((card) => {
                const Icon = card.icon;
                return (
                  <div key={card.title} className="bg-paper p-6">
                    <Icon size={18} strokeWidth={1.5} className="text-terracotta" />
                    <h3 className="mt-6 text-[15px] font-semibold leading-snug tracking-[-0.02em]">
                      {card.title}
                    </h3>
                    <p className="mt-2.5 text-[13px] leading-relaxed text-muted">
                      {card.body}
                    </p>
                  </div>
                );
              })}
            </div>
            <div className="mt-4 grid gap-4 rounded-md border border-line bg-paper p-5 sm:grid-cols-3">
              <div>
                <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted">
                  Program
                </p>
                <p className="mt-1 truncate font-mono text-[11px]">
                  {PROGRAM_ID}
                </p>
              </div>
              <div>
                <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted">
                  Token standard
                </p>
                <p className="mt-1 font-mono text-[11px]">SPL Token · devUSDC</p>
              </div>
              <div>
                <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted">
                  Status
                </p>
                <p className="mt-1 font-mono text-[11px]">Devnet prototype</p>
              </div>
            </div>
          </div>
        </section>

        {/* CTA */}
        <section>
          <div className="mx-auto max-w-[1240px] px-5 py-16 sm:px-8 lg:py-20">
            <div className="grid gap-8 rounded-md border border-ink bg-ink p-7 text-cream sm:p-10 lg:grid-cols-[1fr_auto] lg:items-end">
              <div>
                <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-cream/50">
                  Start with the thing you already share
                </p>
                <h2 className="mt-3 max-w-[620px] font-display text-[clamp(2rem,4vw,3.6rem)] leading-[1.0] tracking-[-0.04em]">
                  Own the asset.
                  <br />
                  Keep the friendship.
                </h2>
                <p className="mt-4 max-w-[440px] text-[13px] leading-relaxed text-cream/65">
                  Tandem is live on Solana devnet. Create a tandem, invite two
                  owners, and run a real sealed-bid exit in minutes.
                </p>
              </div>
              <Link
                href={assetHref}
                className={buttonClasses("light", "lg")}
              >
                Open the app
                <ArrowRight size={15} strokeWidth={1.8} />
              </Link>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}

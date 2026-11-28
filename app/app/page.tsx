import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { OwnershipBar } from "@/components/ui/OwnershipBar";
import { StatusStamp } from "@/components/ui/StatusStamp";
import { buttonClasses } from "@/components/ui/Button";
import { PAYMENT_SYMBOL, PROGRAM_ID } from "@/lib/constants";
import { shortAddress } from "@/lib/format";

const repo = "https://github.com/U-GOD/Tandem";

const specimenMembers = [
  { label: "Alex", shareBps: 4_000, color: "#a64b32" },
  { label: "Sam", shareBps: 3_000, color: "#5d6a50" },
  { label: "Riley", shareBps: 3_000, color: "#a9854f" },
];

const caseRows = [
  {
    date: "01 / March",
    title: "Three friends buy a 1976 Airstream.",
    body: "The title sits in one name. The money sits in a group chat. The weekends are shared without a written rule.",
  },
  {
    date: "02 / October",
    title: "One owner wants out.",
    body: "The reserve is a guess. The others disagree. Nobody wants to force a sale, so the asset sits and the friendship absorbs the cost.",
  },
  {
    date: "03 / Tandem",
    title: "The share becomes a market.",
    body: "The share is locked. Bids are sealed and escrowed. The highest revealed bid settles in one transaction and the cap table updates.",
  },
];

const mechanism = [
  {
    number: "01",
    title: "Request",
    body: "The exiting owner sets a reserve and locks their share. The market has a deadline.",
  },
  {
    number: "02",
    title: "Commit",
    body: "Remaining owners submit a sealed bid. The full amount is escrowed, but the amount stays hidden.",
  },
  {
    number: "03",
    title: "Reveal",
    body: "After the commit window, bidders reveal the amount and salt. The program checks them against the commitment.",
  },
  {
    number: "04",
    title: "Settle",
    body: "The highest revealed bid pays the seller, the fee goes to the treasury, and the share transfers atomically.",
  },
];

const protocolRows = [
  {
    label: "Title custody",
    value:
      "The title NFT lives in a token account owned by the Asset PDA. No single owner can move it.",
  },
  {
    label: "Cap table",
    value:
      "Member shares are basis points held in program accounts. The sum is checked at every transition.",
  },
  {
    label: "Exit market",
    value:
      "A reserve, two deadlines, and a commitment hash. Bids stay sealed until the commit window closes.",
  },
  {
    label: "Settlement",
    value:
      "Payment, fee, share transfer, and authority handover happen in one Solana transaction.",
  },
];

export default function Home() {
  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main>
        <section className="border-b border-line">
          <div className="mx-auto grid max-w-[1240px] gap-10 px-5 py-12 sm:px-8 lg:grid-cols-[1.02fr_0.98fr] lg:items-center lg:gap-14 lg:py-16">
            <div className="animate-rise">
              <div className="flex items-center gap-3">
                <span className="eyebrow">Tandem / shared asset registry</span>
                <span className="h-px w-8 bg-line-strong" />
                <span className="font-mono text-[9px] uppercase tracking-[0.07em] text-muted">
                  Solana devnet
                </span>
              </div>
              <h1 className="mt-5 font-display text-[clamp(2.8rem,5.8vw,5.2rem)] font-[450] leading-[0.94] tracking-[-0.045em]">
                Own things
                <br />
                together.
                <br />
                <span className="italic text-oxide">Exit</span> without
                <br />
                the drama.
              </h1>
              <p className="mt-6 max-w-[440px] text-[13px] leading-[1.65] text-ink-2">
                Tandem is a working registry for the things people own together.
                A program-held title, a clear cap table, and a sealed-bid exit
                that settles in one transaction.
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link href="/app" className={buttonClasses("primary", "lg")}>
                  Open the registry <ArrowRight size={14} />
                </Link>
                <a href="#mechanism" className={buttonClasses("secondary", "lg")}>
                  See the exit mechanism
                </a>
              </div>
              <div className="mt-7 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[9px] uppercase tracking-[0.07em] text-muted">
                <span>Program-held title</span>
                <span className="text-line-strong">/</span>
                <span>Sealed bids</span>
                <span className="text-line-strong">/</span>
                <span>Atomic settlement</span>
              </div>
            </div>

            <div className="animate-rise [animation-delay:100ms]">
              <div className="border border-line bg-paper-2">
                <div className="flex items-center justify-between border-b border-line px-3 py-2">
                  <p className="eyebrow">Specimen folio / 001</p>
                  <StatusStamp status="Active" compact />
                </div>
                <div className="h-[210px] bg-sand">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/photo-1523987355523-c7b5b0dd90a7.jpg"
                    alt="A silver vintage trailer parked in a field at dusk"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-mono text-[9px] uppercase tracking-[0.07em] text-muted">
                        Camper / 3 owners
                      </p>
                      <h2 className="mt-1 font-display text-[26px] leading-[1.02] tracking-[-0.03em]">
                        1976 Airstream
                        <br />
                        Trade Wind
                      </h2>
                    </div>
                    <div className="text-right">
                      <p className="font-mono text-[9px] uppercase tracking-[0.07em] text-muted">
                        Stated value
                      </p>
                      <p className="mt-1 font-mono text-[14px]">
                        3,000 <span className="text-[9px] text-muted">{PAYMENT_SYMBOL}</span>
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 border-t border-line pt-3">
                    <OwnershipBar members={specimenMembers} />
                  </div>

                  <div className="mt-4 border-t border-line pt-3">
                    <div className="flex items-center justify-between">
                      <p className="eyebrow">Exit market</p>
                      <span className="font-mono text-[8px] uppercase tracking-[0.07em] text-muted">
                        Specimen
                      </span>
                    </div>
                    <div className="mt-2 grid grid-cols-3 gap-2">
                      <div>
                        <p className="font-mono text-[8px] uppercase tracking-[0.06em] text-muted">
                          Reserve
                        </p>
                        <p className="mt-0.5 font-mono text-[12px]">1,100</p>
                      </div>
                      <div>
                        <p className="font-mono text-[8px] uppercase tracking-[0.06em] text-muted">
                          Winning bid
                        </p>
                        <p className="mt-0.5 font-mono text-[12px]">1,400</p>
                      </div>
                      <div>
                        <p className="font-mono text-[8px] uppercase tracking-[0.06em] text-muted">
                          Seller net
                        </p>
                        <p className="mt-0.5 font-mono text-[12px] text-oxide-ink">
                          1,386
                        </p>
                      </div>
                    </div>
                    <p className="mt-2 font-mono text-[9px] text-muted">
                      Sealed bids / 1 percent fee / one settlement
                    </p>
                  </div>
                </div>
              </div>
              <p className="mt-2 text-right font-mono text-[9px] text-muted">
                Product specimen, not a live balance.
              </p>
            </div>
          </div>
        </section>

        <section id="problem" className="border-b border-line">
          <div className="mx-auto grid max-w-[1240px] gap-8 px-5 py-12 sm:px-8 lg:grid-cols-[0.78fr_1.22fr] lg:gap-14 lg:py-14">
            <div>
              <p className="eyebrow">The exit problem</p>
              <h2 className="mt-2 max-w-[360px] font-display text-[clamp(1.9rem,3.2vw,2.8rem)] leading-[1.02] tracking-[-0.04em]">
                Easy to start.
                <br />
                <span className="italic text-oxide">Hard to leave.</span>
              </h2>
              <p className="mt-4 max-w-[330px] text-[12px] leading-relaxed text-muted">
                Co-ownership fails at the exit, not at the purchase. Tandem makes
                the exit a rule instead of a negotiation.
              </p>
            </div>
            <div className="border-t border-line">
              {caseRows.map((row) => (
                <div
                  key={row.date}
                  className="grid gap-3 border-b border-line py-4 sm:grid-cols-[92px_1fr] sm:gap-6"
                >
                  <p className="font-mono text-[9px] uppercase tracking-[0.07em] text-muted">
                    {row.date}
                  </p>
                  <div>
                    <h3 className="text-[13px] font-medium">{row.title}</h3>
                    <p className="mt-1 max-w-[540px] text-[11px] leading-relaxed text-muted">
                      {row.body}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="mechanism" className="border-b border-line bg-paper-2">
          <div className="mx-auto grid max-w-[1240px] gap-10 px-5 py-12 sm:px-8 lg:grid-cols-[0.92fr_1.08fr] lg:gap-14 lg:py-14">
            <div>
              <p className="eyebrow">The mechanism</p>
              <h2 className="mt-2 max-w-[420px] font-display text-[clamp(1.9rem,3.2vw,2.8rem)] leading-[1.02] tracking-[-0.04em]">
                A sealed-bid exit,
                <br />
                <span className="italic text-oxide">not a negotiation.</span>
              </h2>
              <div className="mt-5 border-t border-line">
                {mechanism.map((step) => (
                  <div
                    key={step.number}
                    className="grid grid-cols-[32px_1fr] gap-3 border-b border-line py-3"
                  >
                    <span className="font-mono text-[9px] text-muted">
                      {step.number}
                    </span>
                    <div>
                      <h3 className="text-[12px] font-medium">{step.title}</h3>
                      <p className="mt-0.5 text-[11px] leading-relaxed text-muted">
                        {step.body}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="border border-line bg-paper">
              <div className="flex items-center justify-between border-b border-line px-4 py-2">
                <p className="eyebrow">Specimen settlement</p>
                <span className="font-mono text-[9px] text-muted">1 percent fee</span>
              </div>
              <div className="p-4">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Line</th>
                      <th className="right">Value</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      ["Seller share", "40.00%"],
                      ["Reserve", "1,100 devUSDC"],
                      ["Bid A", "1,250 devUSDC"],
                      ["Bid B", "1,400 devUSDC"],
                      ["Winning bid", "1,400 devUSDC"],
                      ["Protocol fee", "14 devUSDC"],
                      ["Seller receives", "1,386 devUSDC"],
                    ].map(([label, value]) => (
                      <tr key={label}>
                        <td className="text-[11px] text-ink-2">{label}</td>
                        <td className="right font-mono text-[11px]">{value}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div className="mt-4 border-t border-line pt-3">
                  <p className="eyebrow">Commitment</p>
                  <pre className="mt-2 overflow-x-auto whitespace-pre-wrap break-words rounded-xs bg-paper-2 p-3 text-[9px] leading-relaxed text-muted">
{`sha256(
  "tandem-bid-v1" ||
  amount_u64_le ||
  salt[32] ||
  bidder ||
  buyout
)`}
                  </pre>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="protocol" className="border-b border-line">
          <div className="mx-auto max-w-[1240px] px-5 py-12 sm:px-8 lg:py-14">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="eyebrow">The protocol</p>
                <h2 className="mt-2 max-w-[460px] font-display text-[clamp(1.9rem,3.2vw,2.8rem)] leading-[1.02] tracking-[-0.04em]">
                  A program,
                  <br />
                  not a custodian.
                </h2>
              </div>
              <a
                href={`https://explorer.solana.com/address/${PROGRAM_ID}?cluster=devnet`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.07em] text-muted hover:text-ink"
              >
                Program {shortAddress(PROGRAM_ID, 5)}
                <ArrowUpRight size={10} />
              </a>
            </div>

            <div className="mt-6 grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
              <dl className="border-t border-line">
                {protocolRows.map((row) => (
                  <div
                    key={row.label}
                    className="grid gap-2 border-b border-line py-3 sm:grid-cols-[130px_1fr] sm:gap-6"
                  >
                    <dt className="font-mono text-[9px] uppercase tracking-[0.07em] text-muted">
                      {row.label}
                    </dt>
                    <dd className="text-[11px] leading-relaxed text-ink-2">
                      {row.value}
                    </dd>
                  </div>
                ))}
              </dl>

              <div className="border border-line bg-paper-2 p-4">
                <div className="flex items-center justify-between">
                  <p className="eyebrow">Program</p>
                  <StatusStamp status="Active" compact />
                </div>
                <p className="mt-3 font-mono text-[10px] text-ink-2">
                  {PROGRAM_ID}
                </p>
                <div className="mt-3 grid grid-cols-2 gap-3 border-t border-line pt-3">
                  <div>
                    <p className="eyebrow">Network</p>
                    <p className="mt-0.5 font-mono text-[10px]">Devnet</p>
                  </div>
                  <div>
                    <p className="eyebrow">Framework</p>
                    <p className="mt-0.5 font-mono text-[10px]">Anchor 1.2</p>
                  </div>
                  <div>
                    <p className="eyebrow">Token</p>
                    <p className="mt-0.5 font-mono text-[10px]">SPL Token</p>
                  </div>
                  <div>
                    <p className="eyebrow">Frontend</p>
                    <p className="mt-0.5 font-mono text-[10px]">Kit 8</p>
                  </div>
                </div>
                <div className="mt-3 border-t border-line pt-3">
                  <p className="eyebrow">PDA seeds</p>
                  <pre className="mt-1.5 text-[9px] leading-relaxed text-muted">
{`asset  = [b"asset", creator, nonce]
member = [b"member", asset, owner]
buyout = [b"buyout", asset, index]
bid    = [b"bid", buyout, bidder]`}
                  </pre>
                </div>
                <a
                  href={repo}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-3 inline-flex items-center gap-1 text-[10px] text-ink underline decoration-line-strong underline-offset-3 hover:decoration-ink"
                >
                  Read the code <ArrowUpRight size={10} />
                </a>
              </div>
            </div>
          </div>
        </section>

        <section className="bg-ink text-cream">
          <div className="mx-auto grid max-w-[1240px] gap-6 px-5 py-10 sm:px-8 lg:grid-cols-[1fr_auto] lg:items-end lg:py-12">
            <div>
              <p className="font-mono text-[9px] uppercase tracking-[0.08em] text-cream/50">
                Registry / open
              </p>
              <h2 className="mt-2 max-w-[540px] font-display text-[clamp(2rem,3.4vw,3rem)] leading-[1.02] tracking-[-0.04em]">
                Open the registry.
              </h2>
              <p className="mt-2 max-w-[440px] text-[11px] leading-relaxed text-cream/60">
                Register a shared asset or walk through a live tandem on Solana
                devnet. Every screen reads real program state.
              </p>
            </div>
            <Link href="/app" className={buttonClasses("light", "lg")}>
              Open the registry <ArrowRight size={14} />
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}

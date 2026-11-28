# Architectural Decision Records

Short records of the decisions that shape Tandem. The full product rationale is
in `docs/RESEARCH.md` and `docs/ARCHITECTURE.md`.

## ADR-001 — Anchor 1.2.2, not Pinocchio

**Decision:** Build the program with Anchor 1.2.2.

**Why:** The MVP needs typed account validation, PDA constraints, IDL generation,
and a TypeScript client under time pressure. Anchor gives the best balance of
correctness and iteration speed. Pinocchio would reduce compute units and binary
size, but the buyout state machine and token CPIs benefit more from Anchor's
safety rails in a hackathon window.

**Consequences:** Slightly larger program and higher compute than a hand-written
native program. The `.so` is ~534 KB and the devnet rent is ~3.8 SOL.

## ADR-002 — Standard SPL Token for the MVP

**Decision:** Use the standard SPL Token program for devUSDC and the title NFT.

**Why:** Devnet USDC-compatible mints are standard SPL Token. Token-2022
transfer hooks, confidential transfers, and metadata extensions add integration
risk and are not needed for the core exit mechanism. The title NFT is a supply-1
SPL mint with app-level metadata stored in the Asset PDA.

**Consequences:** No transfer-hook resale restrictions or confidential amounts in
v1. Token-2022 is a future extension for royalty enforcement and private bids.

## ADR-003 — Title mint is a PDA, not a client keypair

**Decision:** Derive the title mint as `[b"title_mint", asset]` and the asset as
`[b"asset", creator, asset_nonce]`.

**Why:** A client-generated title mint keypair would require a second signature
on `create_asset` and complicate the consumer flow. A PDA title mint makes
creation one wallet signature, keeps the mint authority with the Asset PDA, and
makes the program the custodian by construction.

**Consequences:** The asset nonce is stored in the Asset account. The title mint
address is deterministic from the asset. The title NFT cannot be minted again
because the program has no second mint instruction.

## ADR-004 — Sealed-bid buyout, not an open auction

**Decision:** Use a commit-reveal sealed-bid auction among existing co-owners.

**Why:** Open bidding lets the last bidder snipe and lets co-owners anchor each
other. Sealed bids produce a cleaner price-discovery story and a better demo.
The seller sets a reserve; the highest revealed bid wins.

**Consequences:** Two transactions per bidder (commit + reveal), a fixed reveal
window, and the risk of unrevealed bids. Unrevealed escrow is refundable after
the deadline. The MVP does not support external bidders or partial exits.

## ADR-005 — 1% protocol fee on settlement

**Decision:** Charge 100 bps on the winning bid, paid to `Config.treasury`.

**Why:** It demonstrates a viable business model without taxing the maintenance
vault or primary share sales. The fee is visible in the UI and the settlement
event.

**Consequences:** The treasury must have a token account for the payment mint.
The fee is fixed at initialization in the MVP; governance is future work.

## ADR-006 — One payment mint per deployment

**Decision:** Store `treasury_mint` in `Config`; reject assets with other mints.

**Why:** The fee treasury needs a single settlement asset. The demo uses a
project-created 6-decimal devUSDC mint, so the demo does not depend on an
external faucet.

**Consequences:** A multi-stablecoin deployment needs a config/treasury per mint
or a more general fee router.

## ADR-007 — No backend; the app reads Solana directly

**Decision:** The Next.js app talks to the program via RPC. No database or
custodial backend.

**Why:** The product's value is credible neutrality and program custody. A
backend would add trust and operational surface without helping the core demo.
Activity is read from signatures and accounts.

**Consequences:** The app depends on RPC availability and `getProgramAccounts`
performance. A production version should add an indexer and webhooks for
notifications, while keeping custody on-chain.

## ADR-008 — Demo identities for recording

**Decision:** Generate three devnet/localnet keypairs in
`app/public/demo-keys.json` and expose a role switcher.

**Why:** A multi-party buyout needs three signers. Switching browser wallets
during a three-minute video is fragile. The demo keys sign real transactions and
are clearly labeled devnet-only.

**Consequences:** The file is gitignored and must be removed for production. The
demo is custodial by design; real users use Wallet Standard.

## ADR-009 — Local validator as the source of truth

**Decision:** Run the full lifecycle on `solana-test-validator` before devnet.

**Why:** Devnet SOL is rate-limited and the program rent is significant. The
local validator gives deterministic funding, fast iteration, and real program
execution. Devnet deployment is a separate, final step.

**Consequences:** The local ledger is disposable. Devnet must be seeded again
with the same script. The local screenshots are labeled Localnet.

## ADR-010 — Upgradeable devnet program

**Decision:** Deploy with the default upgrade authority (the deploy wallet).

**Why:** The hackathon window requires iteration and bug fixes. A non-upgradeable
program would be safer but impractical before the demo.

**Consequences:** The deploy wallet is trusted. A production deployment should
move the authority to a multisig, publish reproducible builds, and add a
timelock.

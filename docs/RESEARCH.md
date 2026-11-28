# Dev3pack Solana Hackathon - Research, Concepts, and Selection

Date: 2026-11-28
Author: product/protocol team
Status: decision record

> **Second-pass note (2026-11-28):** This document was produced in an earlier pass. The
> selection of Tandem was re-validated in `docs/DECISION.md`, which also corrects the
> toolchain status: Solana CLI was not present at the start of the second pass, and Anchor
> 1.2.2 is installed from `@anchor-lang/cli`. Do not treat the toolchain table below as a
> verified build result. The product and mechanism decision stands.

## 0. Executive summary

We evaluated 14 product concepts across consumer finance, coordination, RWA, insurance,
governance, commerce, and infrastructure. The winner is **Tandem**, a co-ownership
protocol for expensive assets that gives every co-owner a programmatic, fair exit through
a sealed-bid buyout auction.

Tandem wins because it combines:

- a real, growing consumer problem (co-ownership is increasingly common, but exits are
  governed by group chats, spreadsheets, and unanimous consent);
- a mechanism that is genuinely better on-chain (escrowed bids, commit-reveal privacy,
  neutral custody of the title NFT, atomic share transfer and payment);
- a demo with a clear dramatic beat (one owner exits; the others bid; the share and money
  move in seconds);
- a credible long-term company (the exit layer for co-owned homes, vehicles, boats,
  equipment, and creative assets);
- a feasible 8-hour vertical slice (create asset, sell shares, request exit, commit/reveal
  bids, settle, update cap table).

The closest Web2 analogues are Pacaso, Coshare, Spliyt, SharedVessels, Archipelago, and
Prorata. They validate demand but centralize custody and dictate exit terms. On Solana,
co-ownership and fractionalization experiments exist, but the **programmatic buyout
auction** as a consumer right is not the established pattern. Tandem's differentiation is
the exit mechanism, not the ownership ledger.

## 1. Environment and skills inventory

### 1.1 Local ETHGlobal skills collection

Location found: `/mnt/c/Users/HP/Documents/Project Idea/.agents/skills/ethglobal-skills/`

Contents:

| File | Purpose | Relevance to this project |
|---|---|---|
| `SKILL.md` | Search API for ETHGlobal projects, sponsors, prizes, and winners | Prior-art research and competitive pattern mining; not Solana-specific |
| `HACKATHON_FAQ.md` | Event rules, AI attribution, deadlines, judging, submission norms | Informs documentation, AI attribution, and demo discipline |
| `SPONSOR_RESOURCES.md` | Sponsor docs, MCP servers, install commands | Not directly relevant; no Solana sponsor track selected |

Key transferable principles: research prior art before claiming novelty; document AI
assistance; optimize the submission video; keep the demo under three minutes; build for a
real user, not a sponsor checkbox.

### 1.2 General engineering skills (from the user's `red-zero` collection)

Location: `/mnt/c/Users/HP/Documents/red-zero/.agents/skills/`

| Skill | Principle we will use |
|---|---|
| `codebase-design` | Deep modules, small interfaces, clean seams |
| `domain-modeling` | Glossary, context, ADRs; keep names consistent |
| `implement` | Spec-driven implementation; typecheck and test frequently |
| `tdd` | Red-green-refactor for program logic and critical client code |
| `diagnosing-bugs` | Root-cause investigation, not random fixes |
| `research` | Primary sources, official docs, source code over secondary writeups |
| `code-review` | Standards + spec review before submission |
| `prototype` | Throwaway prototypes only to answer design questions |

### 1.3 Solana-specific skills

No Solana skills were installed locally before this project. We installed the official
Solana Foundation skill non-destructively at:

`/home/fred/projects/dev3pack-solana/.agents/skills/solana-dev/`

Source: `https://github.com/solana-foundation/solana-dev-skill` (v2.8.0, July 2026).

Key guidance adopted:

- `@solana/kit` 8 plugin clients; transaction v1 where wallets support it, v0 fallback.
- Anchor 1.2.x is the default program framework for iteration speed and IDL tooling.
- LiteSVM/Surfpool for tests; devnet deployment.
- Explicit account ownership, signer, PDA, token, and CPI validation.
- Simulate before sending; never request seed phrases; devnet by default.

The skill is newer than the model's training data, so its version and API guidance takes
precedence over assumptions.

### 1.4 Toolchain observed

| Tool | Version / status |
|---|---|
| OS | Ubuntu 26.04.1 LTS, GLIBC 2.43 |
| Node.js | v26.13.0 |
| npm | 11.20.0 |
| pnpm | installed |
| Rust | 1.99.1 |
| Cargo | 1.99.1 |
| Solana CLI | 4.1.2 (installed during this project) |
| Anchor CLI | 1.2.2 |
| Git | installed |
| Devnet RPC | reachable (`solana-core 4.5.0-beta.0` at time of research) |

No private keys, `.env` files, browser data, or unrelated personal documents were read.

## 2. Competitive research: what already exists

We researched official Solana docs, Colosseum winners, Dev3pack's prior winners, and
adjacent products. The short version: almost every category has an incumbent. Originality
must come from a mechanism and a user experience, not from a category name.

### 2.1 Solana ecosystem signals

- Dev3pack judges use Product and Technical rubrics, with code inspection and live demo
  verification. Demo videos must be under three minutes.
- Dev3pack's May 2026 winners included consumer accountability apps (`commit.`, `Stru`)
  that put money on the line, used groups, and made the mechanic visible. This suggests
  judges reward clear consumer mechanics and polished demos, not just infrastructure.
- Colosseum Cypherpunk 2025 winners included Capitola (prediction market aggregator),
  Unruggable (Solana hardware wallet), Yumi Finance (BNPL), Seer (transaction debugging),
  and Autonom (RWA oracle). Consumer and verticalized products did well.
- Solana now has official payment channels (x402/MPP), Kora paymasters, Token-2022
  confidential transfers, Mosaic issuance, and Surfpool testing. These are building
  blocks, not product ideas by themselves.

### 2.2 Category scan and closest analogues

| Category | Existing products / projects | Gap |
|---|---|---|
| ROSCA / savings circles | ROSCASH, Roda, PotLuck, RoundFi, CircleUp, Lendo | Crowded; most are custodial or lack a consumer-grade credit/exit layer |
| Crypto inheritance | Heirloom, solana-deadman-switch, solwill, afterlife, TrustLock | Many hackathon projects; low technical moat |
| Arbitration | Kleros (Ethereum), Accord paper (Solana), AgenC dispute module | Real but hard; cold start, juror quality, legal enforceability |
| Co-ownership | Pacaso, Coshare, Spliyt, SharedVessels, Archipelago, Prorata, SplitOwn | Validates demand; centralized custody and manual exits |
| Fractional RWA | Homebase, SolEstate, OwnBlock, $BLOCK, Lodgic | Mostly investment products; legal/regulatory heavy |
| Payment channels | Solana Foundation payment-channels, pay.sh, x402 | Official infrastructure; not a consumer product |
| P2P insurance | Nova, GadgetGuard, Mão na Roda, Teambrella | Crowded; regulatory and actuarial risk |
| Group finance | Squads, Splits, Splitwise, group wallets | Tools, not consumer agreements with enforceable exits |
| Ticketing / fair drops | GET Protocol, Magic Eden mint mechanics, Ticketmaster | Known category; Token-2022 transfer hooks are a technical angle |
| Habit staking | commit., Stru, Beeminder, StickK | Proven at Dev3pack; avoid copying |
| Platform co-ops | Platform Cooperativism Consortium, eDEV, Mate Protocol | Real movement, little consumer software; governance-heavy |

### 2.3 What this means

The winning product should not be "another X." It should take a real coordination failure
and make a specific, previously expensive or impossible action cheap and credible. For
Tandem, that action is: **one co-owner exits at a market-cleared price without needing
unanimous consent or a lawyer.**

## 3. Concept portfolio (14 concepts)

Scoring weights: originality 20%, user demand 20%, Solana necessity 15%, demo quality 15%,
technical sophistication 10%, differentiation 8%, competitive landscape 4%, feasibility 4%,
long-term potential 2%, winning potential 2%. Scores are 1-10; weighted total is out of 10.

| # | Concept | Category | One-sentence thesis | Weighted |
|---|---|---|---|---|
| 1 | **Tandem** | Consumer / RWA | Co-own expensive assets and exit through a fair on-chain buyout auction. | **8.03** |
| 2 | **Kith** | Consumer finance | Rotating savings circles with discount-auction payouts and portable credit. | 7.60 |
| 3 | **Fairground** | Commerce | Sealed-bid, anti-bot fair drops with enforceable resale caps. | 7.14 |
| 4 | **Harberger** | Mechanism design | Co-own assets with self-assessed share prices and continuous buyouts. | 7.10 |
| 5 | **Accord** | Governance / legal | A Solana-native small-claims court with staked, randomly selected jurors. | 7.03 |
| 6 | **Mutual** | Insurance | Peer-to-peer income/device insurance pools for gig workers. | 7.00 |
| 7 | **Assembly** | Coordination | An operating system for worker-owned platform cooperatives. | 6.83 |
| 8 | **Heirloom** | Consumer | A dead-man's switch estate plan with guardians and conditional releases. | 6.37 |
| 9 | **Layby** | Consumer finance | On-chain layaway with milestone releases and merchant reputation. | 6.15 |
| 10 | **Pact** | Consumer / social | Group trip and event contracts with conditional commitments and refunds. | 6.15 |
| 11 | **FanOwn** | Consumer / sports | Fans co-own a local sports club with real governance and revenue shares. | 6.09 |
| 12 | **Civic** | Governance | Participatory budgeting with quadratic signaling and on-chain execution. | 5.81 |
| 13 | **Provenance** | Reputation / commerce | Verified proof-of-purchase reviews with staked attestations. | 5.69 |
| 14 | **Timebank** | Civic / coordination | Community time credits for reciprocal services. | 5.18 |

### 3.1 Detailed profiles

#### 1. Tandem - co-ownership with a programmatic exit

1. **Name:** Tandem.
2. **One-sentence:** Tandem lets friends and families co-own expensive assets, track shares
   and expenses on-chain, and exit through a sealed-bid buyout auction.
3. **Problem:** Co-ownership is common but fragile. Ownership, contributions, and expenses
   live in group chats and spreadsheets. Exits require unanimous consent or the goodwill of
   whoever holds the title. Capital gets locked; relationships break.
4. **Target users:** Friend groups and families buying camper vans, cars, boats, cabins, and
   equipment; creators co-owning gear; small partnerships.
5. **Why existing solutions are insufficient:** Legal LLCs and spreadsheets are expensive and
   manual. Centralized co-ownership platforms (Pacaso, Coshare, Spliyt) custody the asset and
   dictate exit terms. Multisigs (Squads) require approvals and do not price an exit.
6. **Core innovation:** A neutral co-ownership ledger with a **sealed-bid buyout auction**.
   Any co-owner can request an exit at a reserve price; the remaining co-owners bid privately;
   the highest revealed bid wins; the seller is paid and the share transfers atomically.
7. **Why Solana is essential:** The auction, escrow, and share transfer must settle in
   seconds for a consumer-grade exit. Solana's low fees make small co-ownership stakes and
   expense reimbursements viable. The title NFT can be held by the program, not a platform.
8. **On-chain program functionality:** Asset registry, title NFT custody, share cap table,
   USDC vault, expense approvals, buyout auction state machine, commit-reveal bids, escrow,
   settlement, refunds.
9. **Accounts / PDAs:** `Asset`, `Member`, `Buyout`, `Bid`, `Expense`, `Config`; USDC vault,
   title vault, bid escrow vaults.
10. **Instructions / transitions:** `create_asset` -> `join_asset` -> `activate_asset` ->
    `deposit_funds` / `propose_expense` / `approve_expense` -> `request_buyout` ->
    `commit_bid` -> `reveal_bid` -> `settle_buyout` -> `refund_bid`.
11. **SDKs / integrations:** Anchor 1.2.x, SPL Token, `@solana/kit` 8, Wallet Standard,
    LiteSVM/Anchor tests, devnet USDC-like mint, optional Metaplex metadata later.
12. **Frontend:** Editorial asset page with photography, share ring, member ledger, expense
    approvals, live buyout countdown, sealed-bid flow, transaction receipts.
13. **Security / economic attacks:** Share arithmetic, unauthorized expenses, bid escrow
    theft, reveal omission, reserve manipulation, collusive lowballing, account substitution,
    token mint substitution, double settlement, rent/closure errors.
14. **Difficulty to replicate:** The mechanism is copyable, but the product requires a
    trustworthy title-custody model, a clean auction UX, and legal/ops partnerships. The
    data and reputation of fair exits compound.
15. **Demo:** Three friends co-own a camper. One requests an exit. The other two submit
    sealed bids. The highest bid wins; the seller is paid; the cap table updates. Real devnet
    transactions, under three minutes.
16. **Weaknesses:** Physical title enforcement is off-chain; co-ownership is a crowded Web2
    category; the buyout auction needs liquidity to be fair; legal wrappers are required for
    real assets.
17. **Differentiation:** The **exit layer**, not the ownership ledger. "Own together, exit
    fairly."

#### 2. Kith - savings circles with portable credit

1. **Name:** Kith.
2. **One-sentence:** Kith is a rotating savings circle where members bid for early payout and
   build a portable on-chain credit history by contributing on time.
3. **Problem:** Billions use informal savings circles because banks do not serve them. The
   organizer holds cash and can abscond; early recipients can stop paying; there is no
   portable record of trustworthy behavior.
4. **Target users:** Diaspora and immigrant communities, gig workers, students, church
   groups, market traders.
5. **Why existing solutions are insufficient:** Traditional ROSCAs are trust-based and
   local. Fintech apps digitize the circle but remain custodial. On-chain ROSCAs exist but
   mostly use random payout order and simple collateral; credit portability is weak.
6. **Core innovation:** A discount auction for payout order (chit-fund mechanism) plus a
   portable credit profile that lowers collateral and unlocks future credit.
7. **Why Solana is essential:** Micro-contributions and global circles require low fees and
   fast settlement; the credit profile must be composable across apps.
8. **On-chain program functionality:** Circle state machine, collateral, discount bids,
   contributions, payouts, defaults, credit attestations.
9. **Accounts / PDAs:** `Circle`, `Member`, `Round`, `PayoutBid`, `CreditProfile`, vaults.
10. **Instructions:** `create_circle`, `join_circle`, `start_circle`, `place_payout_bid`,
    `close_bidding`, `contribute`, `claim_payout`, `slash_default`, `complete_circle`.
11. **SDKs / integrations:** Anchor, SPL Token, Solana Attestation Service (optional),
    LiteSVM, USDC.
12. **Frontend:** Circle ring, rotating pot, bid screen, contribution calendar, credit card.
13. **Security / economic attacks:** Collateral evasion, bid manipulation, sybil credit
    farming, default cascades, rounding, payout-order collusion.
14. **Difficulty to replicate:** Credit data and trust compound; the auction mechanism is
    subtle. But the category is crowded.
15. **Demo:** Three friends, $50 each, one bids a 5% discount for early payout, contributions,
    payout, credit score increase.
16. **Weaknesses:** Regulatory (deposit-taking), crowded, credit-score credibility, multi-
    wallet demo friction.
17. **Differentiation:** Credit portability + discount auction, not just custody.

#### 3. Fairground - sealed-bid fair drops

1. **Name:** Fairground.
2. **One-sentence:** Fairground is a fair-drop protocol where buyers submit sealed bids and
   tickets enforce resale price caps on-chain.
3. **Problem:** High-demand drops are dominated by bots and insiders; resale markets are
   opaque and scalped. Fans lose access; organizers lose trust.
4. **Target users:** Event organizers, venues, brands, sneaker/streetwear drops, collectors.
5. **Why existing solutions are insufficient:** Queue-based drops are bot-prone; centralized
   resale caps are unenforceable; NFT drops often reward speed and gas.
6. **Core innovation:** Commit-reveal sealed bids + Token-2022 transfer hooks that enforce a
   resale price cap and royalty on every transfer.
7. **Why Solana is essential:** Cheap commits/reveals, fast settlement, Token-2022 transfer
   hooks, compressed NFTs for scale.
8. **On-chain program functionality:** Drop lifecycle, sealed bids, allocation, ticket mint,
   check-in, resale enforcement, refunds.
9. **Accounts / PDAs:** `Drop`, `Bid`, `Ticket`, `Event`, `ResalePolicy`, vaults.
10. **Instructions:** `create_drop`, `commit_bid`, `reveal_bid`, `allocate`, `claim_ticket`,
    `check_in`, `list_resale`, `buy_resale`, `refund`.
11. **SDKs / integrations:** Anchor, Token-2022 transfer hook, Metaplex/compressed NFTs,
    Wallet Standard, LiteSVM.
12. **Frontend:** Drop page with countdown, sealed-bid flow, allocation reveal, ticket wallet,
    resale market with cap.
13. **Security / economic attacks:** Bid sniping, reveal omission, collusion, transfer-hook
    bypass, mint substitution, check-in replay, refund fraud.
14. **Difficulty to replicate:** Token-2022 transfer-hook enforcement and organizer trust.
15. **Demo:** Create a 100-ticket drop, submit sealed bids, reveal, allocate, try to resell
    above cap (blocked), resell at cap.
16. **Weaknesses:** Crowded ticketing category; legal/consumer protection; organizer adoption.
17. **Differentiation:** Enforceable fairness and resale caps, not another mint page.

#### 4. Harberger - self-assessed co-ownership

1. **Name:** Harberger.
2. **One-sentence:** Co-owners set a live price for their share and can be bought out at that
   price at any time, with a small holding tax.
3. **Problem:** Co-ownership is illiquid; exits require negotiation. Idle owners can squat on
   an asset without using it or selling.
4. **Target users:** Co-owners of assets, licenses, domains, and creative rights.
5. **Why existing solutions are insufficient:** Traditional buy-sell agreements are static;
   auctions are episodic; centralized platforms control the market.
6. **Core innovation:** Harberger self-assessed ownership with continuous forced-sale rights.
7. **Why Solana is essential:** Continuous pricing and micro-taxes require cheap, fast
   transactions.
8. **On-chain program functionality:** Self-assessed prices, holding tax, forced transfer,
   share accounting, tax treasury.
9. **Accounts / PDAs:** `Asset`, `Share`, `Valuation`, `TaxVault`.
10. **Instructions:** `create_asset`, `set_price`, `buy_share`, `pay_tax`, `withdraw`,
    `liquidate`.
11. **SDKs / integrations:** Anchor, SPL Token, Clock, keepers.
12. **Frontend:** Live price tags on shares, tax meter, instant buyout.
13. **Security / economic attacks:** Underpricing to avoid tax, griefing buyouts, tax
    evasion, oracle manipulation, keeper failure.
14. **Difficulty to replicate:** Mechanism is public but culturally unfamiliar.
15. **Demo:** An owner sets a price; another buys the share instantly; tax accrues.
16. **Weaknesses:** Consumer comprehension, tax enforcement, fairness perceptions.
17. **Differentiation:** Continuous liquidity vs. episodic auctions.

#### 5. Accord - Solana small-claims court

1. **Name:** Accord.
2. **One-sentence:** Accord is a Solana-native arbitration protocol for small disputes, with
   staked jurors, commit-reveal voting, and escalating appeals.
3. **Problem:** Online transactions between strangers lack affordable dispute resolution.
   Chargebacks are centralized; courts are expensive; marketplaces are judge and jury.
4. **Target users:** Freelancers, P2P marketplaces, micro-businesses, DAOs.
5. **Why existing solutions are insufficient:** Kleros is Ethereum-only and costly for
   micro-disputes; centralized platforms are siloed; legal courts are uneconomical below
   thousands of dollars.
6. **Core innovation:** Micro-arbitration panels with staked jurors, commit-reveal votes, and
   appeal escalation, priced for $20-$5,000 disputes.
7. **Why Solana is essential:** Cheap votes, fast finality, low fees make 3-juror panels
   viable.
8. **On-chain program functionality:** Case escrow, juror staking, random selection, evidence
   hashes, commit-reveal voting, tally, appeals, payouts, slashing.
9. **Accounts / PDAs:** `Court`, `Juror`, `Case`, `Round`, `Vote`, `Evidence`, `Escrow`.
10. **Instructions:** `init_court`, `stake_juror`, `open_case`, `submit_evidence`,
    `select_jury`, `commit_vote`, `reveal_vote`, `finalize_round`, `appeal`, `execute`.
11. **SDKs / integrations:** Anchor, SPL Token, Switchboard/MagicBlock VRF (or commit-reveal
    jury selection), LiteSVM.
12. **Frontend:** Case file, evidence, juror dashboard, vote commit/reveal, ruling receipt.
13. **Security / economic attacks:** Juror collusion, bribery, sybil staking, selection
    manipulation, evidence authenticity, appeal griefing, stake slashing errors.
14. **Difficulty to replicate:** Legal legitimacy, juror quality, and cold start.
15. **Demo:** A freelancer and client dispute a logo delivery; three jurors review and vote;
    funds release.
16. **Weaknesses:** Complexity, legal enforceability, existing Accord research, cold start.
17. **Differentiation:** Micro-dispute economics and Solana speed.

#### 6. Mutual - P2P insurance pools for gig workers

1. **Name:** Mutual.
2. **One-sentence:** Mutual lets gig workers pool small premiums to cover device loss and
   income interruption, with peer-reviewed claims.
3. **Problem:** Gig workers bear operational risk without employer benefits; traditional
   insurance is expensive, slow, and poorly suited to micro-risks.
4. **Target users:** Delivery riders, drivers, freelancers, creatives.
5. **Why existing solutions are insufficient:** Insurers exclude gig risks; P2P insurance
   experiments are complex and often custodial; claims are opaque.
6. **Core innovation:** Small, risk-matched pools with transparent reserves, peer claim
   review, and automatic payouts.
7. **Why Solana is essential:** Micro-premiums and fast cross-border payouts require low
   fees; transparency builds trust.
8. **On-chain program functionality:** Pool creation, premiums, reserves, claims, peer
   voting, payouts, reinsurance hooks.
9. **Accounts / PDAs:** `Pool`, `Member`, `Policy`, `Claim`, `Vote`, `ReserveVault`.
10. **Instructions:** `create_pool`, `join_pool`, `pay_premium`, `file_claim`, `vote_claim`,
    `settle_claim`, `withdraw_reserve`.
11. **SDKs / integrations:** Anchor, SPL Token, Clock, LiteSVM, optional oracle.
12. **Frontend:** Pool dashboard, coverage card, claim flow, reserve health, member votes.
13. **Security / economic attacks:** Adverse selection, moral hazard, claim fraud, collusion,
    reserve depletion, premium evasion.
14. **Difficulty to replicate:** Actuarial data, regulatory licenses, and trust.
15. **Demo:** A rider files a phone-damage claim; peers vote; payout executes.
16. **Weaknesses:** Regulatory, actuarial, cold start, fraud.
17. **Differentiation:** Community risk pools with transparent reserves.

#### 7. Assembly - platform cooperative OS

1. **Name:** Assembly.
2. **One-sentence:** Assembly is an operating system for worker-owned platform cooperatives:
   membership shares, revenue splits, governance, and fair exits.
3. **Problem:** Gig platforms extract value and leave workers without ownership. Worker co-ops
   lack affordable legal, accounting, and governance software.
4. **Target users:** Delivery drivers, cleaners, freelancers, creative studios, unions.
5. **Why existing solutions are insufficient:** DAOs are token-governed and not co-op-aware;
   LLCs and co-op lawyers are expensive; spreadsheets do not enforce patronage dividends.
6. **Core innovation:** Co-op-specific accounting: one-member-one-vote, membership shares,
   patronage dividends, reserve funds, and buyout formulas.
7. **Why Solana is essential:** Transparent, low-cost revenue distribution and governance for
   small worker groups.
8. **On-chain program functionality:** Membership, shares, revenue deposits, patronage
   allocation, proposals, votes, reserves, exits.
9. **Accounts / PDAs:** `Coop`, `Member`, `ShareLot`, `RevenuePeriod`, `Proposal`, `Vote`,
   `ReserveVault`.
10. **Instructions:** `create_coop`, `join_coop`, `deposit_revenue`, `allocate_patronage`,
    `propose`, `vote`, `execute`, `request_exit`, `buyout`.
11. **SDKs / integrations:** Anchor, SPL Token, Clock, LiteSVM.
12. **Frontend:** Co-op dashboard, member cap table, revenue waterfall, proposals, exit.
13. **Security / economic attacks:** Vote manipulation, revenue diversion, share dilution,
    patronage gaming, buyout manipulation.
14. **Difficulty to replicate:** Legal co-op wrappers and member trust.
15. **Demo:** A delivery co-op splits a payment, votes on a reserve policy, buys out a member.
16. **Weaknesses:** B2B sales, legal complexity, less consumer-demo magic.
17. **Differentiation:** Co-op accounting, not generic DAO tooling.

#### 8. Heirloom - programmable inheritance

1. **Name:** Heirloom.
2. **One-sentence:** Heirloom is a dead-man's switch estate plan with guardians, conditional
   releases, and on-chain distribution.
3. **Problem:** Crypto holders die without a plan; heirs lose access; centralized custodians
   are trusted intermediaries.
4. **Target users:** Crypto holders, families, high-net-worth individuals.
5. **Why existing solutions are insufficient:** Exchanges/custodians require trust; multisigs
   are operationally complex; existing dead-man's switches are simple timers.
6. **Core innovation:** Guardian quorum + conditional releases (age, education, milestones) +
   privacy-preserving check-ins.
7. **Why Solana is essential:** Low-cost periodic check-ins and fast distribution.
8. **On-chain program functionality:** Vault, heartbeat, guardians, beneficiaries, conditions,
   distribution.
9. **Accounts / PDAs:** `Vault`, `Owner`, `Guardian`, `Beneficiary`, `Condition`, `Heartbeat`.
10. **Instructions:** `create_vault`, `check_in`, `add_guardian`, `add_beneficiary`,
    `trigger`, `approve_release`, `claim`.
11. **SDKs / integrations:** Anchor, SPL Token, Clock, optional notification service.
12. **Frontend:** Vault status, check-in, heirs, guardians, release flow.
13. **Security / economic attacks:** Premature release, guardian collusion, lost keys, stale
    check-ins, beneficiary substitution.
14. **Difficulty to replicate:** Trust and legal wrappers; low technical moat.
15. **Demo:** Owner stops checking in; guardians approve; heirs claim.
16. **Weaknesses:** Crowded hackathon category; macabre; trust assumptions.
17. **Differentiation:** Conditional releases and guardian quorum.

#### 9. Layby - on-chain layaway

1. **Name:** Layby.
2. **One-sentence:** Layby lets buyers pay for a product in installments, with the merchant
   releasing it only when fully paid.
3. **Problem:** Millions lack credit cards or affordable credit; layaway is opaque and manual.
4. **Target users:** Students, immigrants, young consumers, merchants.
5. **Why existing solutions are insufficient:** BNPL requires credit; layaway is store-
   specific and paper-based; escrow products are not installment-native.
6. **Core innovation:** Installment escrow with merchant reputation and automatic release.
7. **Why Solana is essential:** Micro-installments and global merchants need low fees.
8. **On-chain program functionality:** Plan creation, installments, escrow, release, refund,
   merchant reputation.
9. **Accounts / PDAs:** `Plan`, `Installment`, `Merchant`, `Escrow`, `Reputation`.
10. **Instructions:** `create_plan`, `pay_installment`, `release`, `cancel`, `refund`,
    `rate_merchant`.
11. **SDKs / integrations:** Anchor, SPL Token, Clock, commerce APIs.
12. **Frontend:** Product page, payment schedule, progress, release receipt.
13. **Security / economic attacks:** Merchant non-delivery, buyer default, fake products,
    refund fraud.
14. **Difficulty to replicate:** Merchant network and fulfillment.
15. **Demo:** Buy a camera in four installments; release on completion.
16. **Weaknesses:** BNPL incumbents; commerce integration; regulatory.
17. **Differentiation:** Installment-native escrow for the unbanked.

#### 10. Pact - group plans with conditional commitments

1. **Name:** Pact.
2. **One-sentence:** Pact lets friends commit money to a group plan, vote on bookings, and get
   automatic refunds if the plan falls through.
3. **Problem:** Group trips and events fail because commitments are vague and money is awkward.
4. **Target users:** Friend groups, families, clubs, event organizers.
5. **Why existing solutions are insufficient:** Splitwise tracks but does not custody; group
   chats are chaotic; booking deposits are manual.
6. **Core innovation:** Conditional commitments with cascading refunds and group voting.
7. **Why Solana is essential:** Low-cost micro-commitments and instant refunds.
8. **On-chain program functionality:** Plan, members, commitments, proposals, votes, bookings,
   cancellation waterfall.
9. **Accounts / PDAs:** `Plan`, `Member`, `Commitment`, `Proposal`, `Vote`, `Escrow`.
10. **Instructions:** `create_plan`, `commit`, `propose_booking`, `vote`, `execute_booking`,
    `cancel`, `refund`.
11. **SDKs / integrations:** Anchor, SPL Token, Clock, Wallet Standard.
12. **Frontend:** Trip page, moodboard, commitment progress, vote, refund.
13. **Security / economic attacks:** Collusion, last-minute cancellation, vote manipulation,
    refund griefing.
14. **Difficulty to replicate:** Consumer distribution; low technical moat.
15. **Demo:** Four friends plan a cabin; one cancels; refunds adjust automatically.
16. **Weaknesses:** Group wallet vibe; crowded social finance.
17. **Differentiation:** Conditional refund waterfall.

#### 11. FanOwn - fan-owned sports club

1. **Name:** FanOwn.
2. **One-sentence:** FanOwn lets supporters co-own a local sports club with real governance
   and revenue shares.
3. **Problem:** Fans invest emotionally but have no ownership; clubs are controlled by wealthy
   owners; community clubs struggle to raise capital.
4. **Target users:** Supporters' trusts, lower-league clubs, fan communities.
5. **Why existing solutions are insufficient:** Fan tokens are speculative and governance-
   light; traditional share offerings are expensive and illiquid.
6. **Core innovation:** Regulated community share issuance with one-member-one-vote and
   revenue distributions.
7. **Why Solana is essential:** Global fan participation and low-cost distributions.
8. **On-chain program functionality:** Membership shares, governance, revenue, reserves,
   transfers.
9. **Accounts / PDAs:** `Club`, `Member`, `ShareLot`, `Proposal`, `Vote`, `RevenueVault`.
10. **Instructions:** `create_club`, `buy_shares`, `propose`, `vote`, `distribute_revenue`,
    `transfer_shares`.
11. **SDKs / integrations:** Anchor, SPL Token, Token-2022 (securities restrictions), LiteSVM.
12. **Frontend:** Club page, cap table, votes, fixtures, revenue.
13. **Security / economic attacks:** Securities law, vote manipulation, revenue diversion,
    share transfer restrictions.
14. **Difficulty to replicate:** Club relationships and legal structure.
15. **Demo:** Fans buy shares, vote on a kit, receive ticket revenue.
16. **Weaknesses:** Regulatory, niche, legal.
17. **Differentiation:** Real ownership, not fan tokens.

#### 12. Civic - participatory budgeting

1. **Name:** Civic.
2. **One-sentence:** Civic lets a community allocate a real budget through quadratic signaling
   and on-chain execution.
3. **Problem:** Participatory budgeting is opaque, low-turnout, and manually executed.
4. **Target users:** Student unions, neighborhoods, DAOs, municipalities.
5. **Why existing solutions are insufficient:** Surveys and spreadsheets are opaque; token
   voting is plutocratic; existing tools do not execute payments.
6. **Core innovation:** Quadratic signaling + milestone escrow + transparent execution.
7. **Why Solana is essential:** Cheap micro-signals and fast payouts.
8. **On-chain program functionality:** Budget, proposals, quadratic votes, matching, milestone
   releases.
9. **Accounts / PDAs:** `Budget`, `Proposal`, `Vote`, `Milestone`, `Treasury`.
10. **Instructions:** `create_budget`, `propose`, `signal`, `finalize`, `fund_milestone`,
    `approve_milestone`.
11. **SDKs / integrations:** Anchor, SPL Token, Clock, identity/verification.
12. **Frontend:** Budget map, proposal cards, quadratic vote slider, milestone tracker.
13. **Security / economic attacks:** Sybil voting, collusion, proposal spam, milestone fraud.
14. **Difficulty to replicate:** Civic adoption and identity.
15. **Demo:** A student union allocates 1,000 USDC across five proposals.
16. **Weaknesses:** Adoption, identity, low urgency.
17. **Differentiation:** Execution, not just signaling.

#### 13. Provenance - verified purchase reviews

1. **Name:** Provenance.
2. **One-sentence:** Provenance is a verified review protocol where a reviewer proves they
   bought and used a product before reviewing it.
3. **Problem:** Fake reviews distort commerce; platforms are judge and jury.
4. **Target users:** Marketplaces, brands, consumers.
5. **Why existing solutions are insufficient:** Platform reviews are siloed and gameable;
   on-chain reviews lack purchase proof.
6. **Core innovation:** Proof-of-purchase attestations + staked reviews + dispute resolution.
7. **Why Solana is essential:** Low-cost attestations and composable reputation.
8. **On-chain program functionality:** Purchase attestations, reviews, stakes, challenges,
   reputation.
9. **Accounts / PDAs:** `Product`, `Purchase`, `Review`, `Stake`, `Challenge`.
10. **Instructions:** `attest_purchase`, `review`, `stake`, `challenge`, `resolve`.
11. **SDKs / integrations:** Anchor, SPL Token, commerce APIs, attestation service.
12. **Frontend:** Product page, verified badge, review composer, challenge flow.
13. **Security / economic attacks:** Fake purchases, review bombing, stake collusion, privacy.
14. **Difficulty to replicate:** Commerce integrations and network effects.
15. **Demo:** Buy a product, leave a verified review, challenge a fake review.
16. **Weaknesses:** Platform adoption, privacy, low technical moat.
17. **Differentiation:** Purchase-proof, not another review site.

#### 14. Timebank - community time credits

1. **Name:** Timebank.
2. **One-sentence:** Timebank lets neighbors exchange services using time credits, with
   reputation and dispute resolution.
3. **Problem:** Local skills go unused; money is scarce; reciprocity is informal and fragile.
4. **Target users:** Neighborhoods, students, retirees, community organizations.
5. **Why existing solutions are insufficient:** Facebook groups and spreadsheets are chaotic;
   time banks are local and manual.
6. **Core innovation:** Portable time credits with verified service completion.
7. **Why Solana is essential:** Micro-transactions and global community portability.
8. **On-chain program functionality:** Credits, service listings, completion attestations,
   reputation, disputes.
9. **Accounts / PDAs:** `Community`, `Member`, `Listing`, `Exchange`, `Credit`.
10. **Instructions:** `join`, `list_service`, `accept`, `complete`, `dispute`, `transfer`.
11. **SDKs / integrations:** Anchor, SPL Token (or custom credits), Wallet Standard.
12. **Frontend:** Community board, service cards, credit balance, reputation.
13. **Security / economic attacks:** Fake completions, credit inflation, sybil, disputes.
14. **Difficulty to replicate:** Community density.
15. **Demo:** A neighbor fixes a bike, earns credits, spends them on tutoring.
16. **Weaknesses:** Niche, low urgency, adoption.
17. **Differentiation:** Time-based mutual credit.

## 4. Shortlist and adversarial review

Shortlisted distinct concepts: **Tandem, Kith, Fairground, Accord, Mutual**.
Harberger is treated as a pricing mechanism variant of Tandem and eliminated on consumer
comprehension and feasibility, not because the mechanism is weak.

### 4.1 Tandem

- **Why judges might reject it:** "This is a shared LLC with a smart contract." "Physical
  title is not enforceable on-chain." "Co-ownership apps already exist."
- **Existing product threat:** Pacaso, Coshare, Spliyt, SharedVessels. They validate demand
  but centralize custody and exits.
- **Technically difficult:** Commit-reveal sealed bids, escrow, share accounting, title NFT
  custody, expense approvals, secure CPIs, time-based state transitions.
- **Strongest counterargument:** A database plus a lawyer can do the same thing.
- **Rebuttal:** A database cannot custody funds or the title NFT, cannot enforce a buyout
  without unanimity, and cannot give the seller credible settlement. The program is the
  neutral referee. The demo shows an exit in seconds, not weeks.
- **What makes it differentiated:** The exit mechanism and the consumer experience, not the
  cap table.
- **Can it be demonstrated in under 3 minutes?** Yes: request exit -> two sealed bids ->
  settle -> updated cap table.

### 4.2 Kith

- **Why judges might reject it:** "ROSCAs already exist on-chain." "This is a savings app
  with a lottery." "Regulatory risk."
- **Existing product threat:** ROSCASH, Roda, PotLuck, RoundFi, CircleUp. Crowded.
- **Technically difficult:** Collateral, discount auction, credit scoring, default handling,
  multi-wallet coordination.
- **Strongest counterargument:** The core mechanic is well-known and the credit score is
  hard to make credible.
- **What makes it differentiated:** Discount-auction payout pricing + portable credit, but
  the demo requires more explanation than Tandem.
- **Can it be demonstrated in under 3 minutes?** Yes, but the "aha" is less visual.

### 4.3 Fairground

- **Why judges might reject it:** "Ticketing is a known category." "Token-2022 transfer hooks
  are a feature, not a company." "Legal/consumer protection."
- **Existing product threat:** GET Protocol, Magic Eden, Ticketmaster.
- **Technically difficult:** Transfer-hook enforcement, allocation fairness, check-in,
  refunds, bot resistance.
- **Strongest counterargument:** The fairness claim is hard to prove; organizers may not
  adopt.
- **What makes it differentiated:** Enforceable resale caps and sealed-bid allocation.
- **Can it be demonstrated in under 3 minutes?** Yes: drop, bid, reveal, resale cap blocked.

### 4.4 Accord

- **Why judges might reject it:** "Kleros already does this." "There is already an Accord
  paper for Solana." "Juror quality and legal enforceability."
- **Existing product threat:** Kleros, Accord (arXiv 2610.20666), AgenC disputes.
- **Technically difficult:** Random jury selection, commit-reveal, appeals, slashing,
  evidence, cold start.
- **Strongest counterargument:** A court needs legitimacy and liquidity; a hackathon demo
  cannot prove either.
- **What makes it differentiated:** Micro-dispute economics on Solana, but the category is
  academically crowded.
- **Can it be demonstrated in under 3 minutes?** Yes, but the implementation risk is high.

### 4.5 Mutual

- **Why judges might reject it:** "P2P insurance has been tried." "Regulatory and actuarial
  risk." "Adverse selection."
- **Existing product threat:** Nova, GadgetGuard, Teambrella, Mão na Roda.
- **Technically difficult:** Claims voting, reserves, fraud, underwriting.
- **Strongest counterargument:** A small pool cannot absorb correlated risk; insurance is
  regulated.
- **What makes it differentiated:** Gig-worker-specific risk pools and transparent reserves.
- **Can it be demonstrated in under 3 minutes?** Yes: claim filed, peers vote, payout.

## 5. Winner: Tandem

Tandem has the highest weighted score (8.03) and the best combination of:

1. **Originality of mechanism:** programmatic buyout auction for co-owned assets.
2. **Real user demand:** co-ownership is growing; exits are the pain.
3. **Solana-native necessity:** escrow, atomic settlement, title custody, low fees.
4. **Technical sophistication:** PDAs, SPL Token CPIs, commit-reveal, weighted approvals,
   time-based state machine.
5. **Demo quality:** a dramatic, visual exit in under three minutes.
6. **Feasibility:** a vertical slice is achievable in the available window.
7. **Long-term potential:** the exit layer for homes, vehicles, boats, equipment, and rights.

It is not the easiest idea. It is the strongest idea that can be implemented credibly.

## 6. Prior-art honesty statement

We do not claim that co-ownership, buy-sell agreements, sealed-bid auctions, or commit-reveal
mechanisms are new in isolation. They are established in law and mechanism design. Tandem's
contribution is the combination and the consumer product: a neutral on-chain registrar that
custodies the title, holds the escrow, and makes a fair exit a programmatic right. We will
state this precisely in the README and demo, and we will not claim a security audit.

## 7. Sources consulted

- Solana official docs, skills, payment channels, x402, pay.sh.
- Solana Foundation `solana-dev-skill` v2.8.0.
- Dev3pack hackathon site and prior-edition winner posts.
- Colosseum Cypherpunk 2025 winner recap.
- Kleros, Accord (arXiv 2610.20666), AgenC, ROSCASH, Roda, PotLuck, RoundFi, CircleUp.
- Pacaso, Coshare, Spliyt, SharedVessels, Archipelago, Prorata, SplitOwn.
- Nova, GadgetGuard, Teambrella, Mão na Roda.
- Platform Cooperativism Consortium, eDEV, Mate Protocol.
- Solana Mobile CLOCK IN winners, Solana Community Awards 2026.

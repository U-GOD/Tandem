# Tandem - Product and Protocol Architecture

Status: implementation specification
Date: 2026-11-28

## 1. Product thesis

**Tandem is the exit layer for co-ownership.**

Friends and families increasingly buy expensive things together: camper vans, cars, boats,
cabins, equipment, creative assets. Buying together is easy. Exiting is not. The asset is
usually titled in one person's name, the money lives in a group chat, and any owner who
wants out needs unanimous consent or a lawyer. The result is locked capital and damaged
relationships.

Tandem gives a co-ownership group:

- a neutral on-chain cap table;
- a program-owned title NFT that cannot be unilaterally moved;
- a shared USDC vault for maintenance and expenses;
- a **programmatic exit**: any owner can request a buyout at a reserve price, the remaining
  owners submit sealed bids, and the highest bid wins in one atomic settlement.

The tagline: **Own things together. Exit without the drama.**

## 2. Why Solana

- The buyout must settle in seconds, not days. Co-owners will not use a process that takes a
  week of on-chain waiting.
- Fees must be low enough for small maintenance contributions and small share purchases.
- The title NFT and USDC escrow can be held by a program, not a company.
- Co-owners can be anywhere; the ledger is global and portable.
- Commit-reveal bids need cheap transactions; Solana makes the two-step bid practical.

## 3. Users and jobs

### 3.1 Primary user

A small group of 2-8 people who already know each other and are buying or already own an
asset together. The organizer is the "steward" who creates the asset and sells shares. The
other co-owners join via an invite link.

### 3.2 Jobs to be done

- "Show me exactly what I own and what everyone else owns."
- "Collect and spend money for the asset without a treasurer."
- "Let me leave without forcing a fire sale or begging for approval."
- "Give me a fair, transparent price for my share."
- "Keep the title and the money out of any single person's wallet."

### 3.3 Non-goals for the MVP

- Legal title transfer for physical assets (handled by an off-chain legal wrapper later).
- Financing or mortgages.
- Public marketplace for shares.
- Usage scheduling and bookings.
- Fiat on/off ramps.

## 4. Product surfaces

### 4.1 Landing page

- Editorial hero with a real camper/cabin/boat image.
- One-sentence value proposition and a three-step explanation: "Create a tandem -> Invite
  co-owners -> Exit through a buyout."
- A live devnet asset card as proof.
- Clear "Launch app" and "View GitHub" actions.
- No fake metrics, no fake testimonials, no token price.

### 4.2 App shell

Routes:

| Route | Purpose |
|---|---|
| `/app` | Registry: every tandem, open exits, recent records, latest signatures |
| `/app/create` | Single-page asset registration with a live draft preview |
| `/app/asset/[address]` | Asset folio: cap table, maintenance, dissolution, deed, record, exit market |
| `/app/activity` | Registry-wide record and decoded program signatures |

Navigation: a top utility bar, a registry rail indexing live tandems, and a persistent exit
market on the asset page. On mobile the rail opens as a drawer and the exit market moves
directly below the asset header. The network label is always visible. The wallet control is
top right.

### 4.3 Asset page

Header: asset photo, name, category, status badge, asset value, your share.

Primary panels:

1. **Asset header** - photo, name, description, status, stated value, your share, vault
   balance, authority, document fingerprint.
2. **Cap table** - a plain proportional summary line and a member table with role, share,
   contributed capital, and status. Exiting shares remain visible.
3. **Maintenance** - vault balance, deposit form, expense proposals, weighted approvals,
   and payment status.
4. **Dissolution** - whole-asset exit: proposal, weighted approvals, title transfer, and
   pro-rata claims.
5. **Deed and record** - identifiers, title mint, vault addresses, document hash, and a
   derived record of on-chain events.
6. **Exit market** - persistent right rail on desktop: request, sealed bids, reveal,
   settlement, cancellation, expiry, and refunds.

### 4.4 Create flow

A single document-like registration form shows the asset record as it will appear in the
registry. The form captures name, category, description, photo URL, stated value, and a
local document hash. A live draft preview updates as the fields change. One confirmation
dialog summarizes the record, then the wallet signs `create_asset`; the title NFT is minted
into the program vault.

### 4.5 Join flow

- Shows asset, remaining shares, price, creator, current members.
- Wallet signs `join_asset`; USDC transfers to the creator; member PDA is created.
- If the asset is not active yet, show "Funding" and the remaining allocation.

### 4.6 Buyout flow

1. **Request** - seller sets a reserve price and commit/reveal windows.
2. **Commit** - each remaining member submits a sealed bid. The UI explains that the bid is
   hidden until reveal and the USDC is escrowed.
3. **Reveal** - each bidder reveals amount + salt. The UI shows only whether the bid is valid,
   not the amount, until settlement.
4. **Settle** - anyone can settle after the reveal deadline. The winner pays the seller, the
   share transfers, and the cap table updates.
5. **Refund** - losing bidders reclaim their escrow; the winner reclaims any unused escrow.

### 4.7 Dissolution flow

1. **Propose** - an active owner names the wallet that will receive the title NFT.
2. **Approve** - active members approve; weight is their share in basis points.
3. **Execute** - once approval is above 50 percent, anyone can transfer the title NFT and
   snapshot the maintenance vault.
4. **Claim** - each active member claims their pro-rata share. The final claim sweeps
   rounding dust.
5. **Cancel** - the proposer can cancel before execution; the proposal account closes and
   its rent returns.

### 4.8 States

- Wallet not connected.
- Wrong network.
- No tandems (empty state with create CTA).
- Loading (plain text, not decorative skeletons).
- Transaction pending / confirmed / failed (with explorer link and error message).
- Buyout commit phase / reveal phase / settling / settled / cancelled.
- Insufficient devUSDC balance.
- Asset not active / shares sold out.
- RPC error with retry.

## 5. On-chain architecture

### 5.1 Framework choice

**Anchor 1.2.2.** Reasons:

- Fast iteration with typed accounts, constraints, IDL, and TS client.
- Automatic owner/discriminator checks.
- Mature SPL Token CPI helpers.
- Enough control for the buyout state machine.
- Pinocchio would be faster at runtime but slower to build and test in the window.

### 5.2 Program ID

Generated at deploy time. The README will contain the actual devnet address. No address is
invented in this document.

### 5.3 Token model

- **Payment token:** a devnet SPL Token with 6 decimals, referred to as **devUSDC** in the UI.
  The program accepts any SPL Token mint configured at asset creation. The demo uses a
  project-created devUSDC mint so the demo does not depend on an external faucet.
- **Title token:** an SPL Token with 0 decimals and supply 1, minted at asset creation. The
  mint authority is the `Asset` PDA; the token account is owned by the `Asset` PDA. The title
  token represents the asset's digital title. For physical assets, the title token is a deed
  hash; for digital assets, it can be the asset itself.
- **No Token-2022 in the MVP.** Standard SPL Token is simpler and compatible with devnet
  USDC. Token-2022 transfer hooks are a future extension for resale restrictions.

### 5.4 Account layouts

All amounts are `u64` in token base units. Shares are `u16` basis points (10,000 = 100%).
Use `u128` for intermediate multiplication.

#### Config (singleton PDA)

Seeds: `[b"config"]`

| Field | Type | Notes |
|---|---|---|
| admin | Pubkey | deployer/admin |
| treasury | Pubkey | USDC token account for fees |
| fee_bps | u16 | e.g. 100 = 1% |
| paused | bool | emergency pause |
| bump | u8 | |

#### Asset

Seeds: `[b"asset", creator.key().as_ref(), &asset_nonce.to_le_bytes()]`

| Field | Type | Notes |
|---|---|---|
| creator | Pubkey | initial steward |
| authority | Pubkey | can activate/update metadata; starts as creator |
| title_mint | Pubkey | supply-1 title token |
| payment_mint | Pubkey | devUSDC mint |
| usdc_vault | Pubkey | token account owned by Asset PDA |
| title_vault | Pubkey | token account owned by Asset PDA |
| name | String (max 64) | |
| category | String (max 32) | camper, car, boat, cabin, equipment, other |
| description | String (max 280) | |
| image_url | String (max 200) | |
| document_hash | [u8; 32] | hash of off-chain agreement/docs |
| asset_value | u64 | stated value in payment base units |
| creator_min_share_bps | u16 | e.g. 1,000 |
| member_count | u16 | |
| buyout_index | u32 | increments per buyout |
| expense_index | u32 | increments per expense |
| status | AssetStatus | Funding, Active, Buyout, Dissolved |
| created_at | i64 | |
| bump | u8 | |

Size estimate: 8 discriminator + 32*6 + strings (~600) + numbers (~80) = ~1,100 bytes.
Use `#[max_len]` on strings and `InitSpace`.

#### Member

Seeds: `[b"member", asset.key().as_ref(), owner.key().as_ref()]`

| Field | Type | Notes |
|---|---|---|
| asset | Pubkey | |
| owner | Pubkey | |
| share_bps | u16 | 0-10,000 |
| contributed | u64 | primary purchase amount |
| joined_at | i64 | |
| status | MemberStatus | Active, Exiting, Exited |
| bump | u8 | |

#### Buyout

Seeds: `[b"buyout", asset.key().as_ref(), &asset.buyout_index.to_le_bytes()]`

| Field | Type | Notes |
|---|---|---|
| asset | Pubkey | |
| index | u32 | |
| seller | Pubkey | member requesting exit |
| seller_share_bps | u16 | locked at request |
| reserve_price | u64 | minimum bid |
| commit_deadline | i64 | unix timestamp |
| reveal_deadline | i64 | unix timestamp |
| highest_bidder | Option<Pubkey> | updated on reveal |
| highest_amount | u64 | |
| bid_count | u16 | |
| status | BuyoutStatus | Committing, Revealing, Settled, Cancelled |
| created_at | i64 | |
| bump | u8 | |

#### Bid

Seeds: `[b"bid", buyout.key().as_ref(), bidder.key().as_ref()]`

| Field | Type | Notes |
|---|---|---|
| buyout | Pubkey | |
| bidder | Pubkey | |
| commitment | [u8; 32] | sha256(domain || amount || salt || bidder || buyout) |
| escrow_amount | u64 | transferred to bid vault |
| revealed_amount | u64 | 0 until reveal |
| status | BidStatus | Committed, Revealed, Won, Refunded |
| bump | u8 | |

#### Bid escrow vault

Seeds: `[b"bid_vault", bid.key().as_ref()]`
Token account owned by the `Bid` PDA, mint = asset.payment_mint.

#### Expense

Seeds: `[b"expense", asset.key().as_ref(), &asset.expense_index.to_le_bytes()]`

| Field | Type | Notes |
|---|---|---|
| asset | Pubkey | |
| index | u32 | |
| proposer | Pubkey | |
| payee | Pubkey | token account owner |
| amount | u64 | |
| category | String (max 32) | repair, insurance, storage, other |
| receipt_hash | [u8; 32] | |
| approvals | Vec<Pubkey> (max 8) | members who approved |
| approval_weight_bps | u16 | sum of approver shares |
| status | ExpenseStatus | Pending, Paid, Rejected |
| created_at | i64 | |
| bump | u8 | |

#### Dissolution

Seeds: `[b"dissolution", asset.key().as_ref()]`

| Field | Type | Notes |
|---|---|---|
| asset | Pubkey | |
| proposer | Pubkey | member who opened the proposal |
| title_recipient | Pubkey | wallet that receives the title NFT |
| approvals | Vec<Pubkey> (max 8) | members who approved |
| approval_weight_bps | u16 | sum of approver shares |
| vault_snapshot | u64 | maintenance balance at execution |
| claimed_weight_bps | u16 | sum of shares that have claimed |
| executed | bool | title has transferred |
| created_at | i64 | |
| executed_at | i64 | 0 before execution |
| bump | u8 | |

One proposal PDA exists per asset at a time. Canceling closes it, so a new proposal can be
opened later. Execution keeps the PDA so owners can claim their shares.

### 5.5 PDA relationships

```text
Config
  └── treasury token account

Asset (title_mint)
  ├── usdc_vault (token account, owner = Asset PDA)
  ├── title_vault (token account, owner = Asset PDA, amount = 1)
  ├── Member (asset, owner)  × 2..8
  ├── Expense (asset, index) × N
  ├── Dissolution (asset)
  └── Buyout (asset, index)
        └── Bid (buyout, bidder)
              └── bid_vault (token account, owner = Bid PDA)
```

### 5.6 Instruction specification

#### `initialize_config(fee_bps: u16)`

- Accounts: `admin` (signer, payer), `config` (init PDA), `treasury` (token account, mint
  validated against the first asset? Config is generic; treasury mint is stored).
- Creates the singleton config. Admin only. Can be called once.
- For the MVP, the fee is 100 bps and treasury is a devUSDC token account.

#### `create_asset(...)`

Args: `name`, `category`, `description`, `image_url`, `document_hash`, `asset_value`,
`creator_share_bps`, `payment_mint`, `title_uri` (optional metadata string).

Accounts: creator (signer, payer), config, asset (init PDA), title_mint (init mint, 0
decimals, authority = asset), usdc_vault (init token account, owner = asset), title_vault
(init token account, owner = asset), creator_member (init PDA), token program, system
program, rent.

Behavior:
- Validate `creator_share_bps` between `creator_min_share_bps` (e.g., 1,000) and 10,000.
- Validate `asset_value > 0`.
- Mint 1 title token to `title_vault`.
- Create the creator's Member with `share_bps = creator_share_bps`.
- Set asset status = Funding.
- Emit `AssetCreated`.

#### `join_asset(shares_bps: u16)`

Accounts: buyer (signer, payer), asset (mut), creator (mut, receives USDC), creator_member
(mut), buyer_member (init PDA), usdc_vault (init if needed? The vault exists), buyer_usdc
(mut), creator_usdc (mut), token program, system program.

Behavior:
- Asset must be `Funding`.
- Buyer != creator.
- `shares_bps > 0`; `creator_member.share_bps >= shares_bps + creator_min_share_bps`.
- Cost = `asset_value * shares_bps / 10_000` (u128).
- Transfer cost from buyer to creator.
- Decrement creator_member.share_bps; set buyer_member.share_bps = shares_bps.
- Increment member_count.
- Emit `SharesPurchased`.

#### `activate_asset()`

- Authority only.
- Asset must be Funding, member_count >= 2, creator_member.share_bps >= creator_min_share_bps.
- Set status = Active.
- Emit `AssetActivated`.

#### `update_asset_metadata(...)`

- Authority only; asset must not be Dissolved.
- Update name/description/image/document hash. Not asset_value or shares after activation.
- Emit `MetadataUpdated`.

#### `deposit_funds(amount: u64)`

- Any active member.
- Transfer from member's USDC account to asset vault.
- Emit `FundsDeposited`.

#### `propose_expense(amount, payee, category, receipt_hash)`

- Any active member; asset must be Active or Buyout.
- Amount <= vault balance.
- Create Expense PDA with index, approvals empty, status Pending.
- Increment asset.expense_index.
- Emit `ExpenseProposed`.

#### `approve_expense()`

- Any active member who is not already in approvals.
- Add signer to approvals; add signer's Member.share_bps to approval_weight_bps.
- If approval_weight_bps > 5,000 (strict majority of 10,000), transfer amount from asset
  vault to payee token account; mark Paid.
- Validate payee token account mint and owner.
- Emit `ExpenseApproved` / `ExpensePaid`.

#### `request_buyout(reserve_price, commit_seconds, reveal_seconds)`

- Seller must be an Active member with share_bps > 0.
- Asset must be Active.
- Validate `reserve_price > 0`, `commit_seconds >= 30`, `reveal_seconds >= 30`.
- Lock seller's Member.status = Exiting, seller_share_bps = share_bps.
- Create Buyout PDA with status Committing, deadlines = Clock::unix_timestamp + windows.
- Increment asset.buyout_index; set asset.status = Buyout.
- Emit `BuyoutRequested`.

#### `cancel_buyout()`

- Seller only; only if no bids and before commit_deadline (or no revealed bids after reveal
  deadline).
- Unlock seller; status Cancelled; asset Active.
- Emit `BuyoutCancelled`.

#### `commit_bid(commitment: [u8; 32], escrow_amount: u64)`

- Bidder must be an Active member, not the seller.
- Buyout status Committing; now < commit_deadline.
- `escrow_amount >= reserve_price`.
- Create Bid PDA (init) with status Committed.
- Create bid vault token account (init, owner = bid PDA).
- Transfer escrow_amount from bidder's USDC account to bid vault.
- Increment bid_count.
- Emit `BidCommitted` (no amount).

#### `reveal_bid(amount: u64, salt: [u8; 32])`

- Bidder only; Bid status Committed; Buyout status Committing or Revealing; now >=
  commit_deadline? The reveal window should start after commit_deadline. We can allow reveal
  after commit_deadline and before reveal_deadline. If we allow reveal during commit phase,
  the bid would be visible and could influence others. So require `now >= commit_deadline`.
- Verify `commitment == sha256("tandem-bid" || amount_le || salt || bidder || buyout)`.
- `amount >= reserve_price` and `amount <= escrow_amount`.
- Set revealed_amount; status Revealed.
- If amount > buyout.highest_amount, update highest_bidder/highest_amount.
- Set buyout.status = Revealing if it was Committing.
- Emit `BidRevealed` (no amount until settle? The transaction logs will show the amount; that's
  public on-chain. For privacy during the reveal window, we can emit only the bidder. But the
  instruction data is public anyway. Commit-reveal prevents pre-reveal front-running, not
  post-reveal privacy. That's fine.)

#### `settle_buyout()`

- Buyout status Committing or Revealing; now >= reveal_deadline.
- If highest_bidder exists and highest_amount >= reserve:
  - Transfer highest_amount from winning bid vault to seller's USDC account.
  - Transfer fee (highest_amount * fee_bps / 10_000) from winning bid vault to config.treasury.
    The seller receives `highest_amount - fee`.
  - Transfer seller_member.share_bps to winner_member.share_bps; set seller_member.share_bps
    = 0, status Exited; winner_member.share_bps += seller_share_bps (checked <= 10,000).
  - If seller is asset.authority, set authority = winner.
  - Mark winning bid Won; buyout Settled; asset Active.
  - Emit `BuyoutSettled`.
- Else:
  - Mark buyout Cancelled; seller_member.status = Active; asset Active.
  - Emit `BuyoutCancelled`.
- Losing/unrevealed bidders refund via `refund_bid`.

#### `refund_bid()`

- Bidder only.
- Allowed if:
  - Buyout Settled or Cancelled, or
  - Buyout Revealing and now >= reveal_deadline and bid status Committed (unrevealed), or
  - Bid status Refunded/Won with remaining escrow (winner's unused escrow).
- Transfer `bid_vault.amount` (remaining escrow) to bidder's USDC account.
- Close bid vault and bid PDA; rent to bidder.
- Mark status Refunded (or WonRefunded).
- Emit `BidRefunded`.

#### `propose_dissolution(title_recipient: Pubkey)`

- Any active member may propose while the asset is Active.
- The proposer is recorded as approved with their current share weight.
- Creates the `Dissolution` PDA; fails if one already exists.

#### `approve_dissolution()`

- Only active members may approve, once each.
- Adds the member's current share to `approval_weight_bps`.

#### `execute_dissolution()`

- Requires approval weight > 50 percent, asset Active, and the recipient token account to
  match the stored recipient and title mint.
- Transfers the supply-1 title NFT from the program vault to the recipient.
- Snapshots the maintenance vault and marks the asset Dissolved.

#### `claim_dissolution_proceeds()`

- Requires the asset to be Dissolved and the dissolution executed.
- Pays `vault_snapshot * share_bps / 10_000`; the final claim sends the remaining vault
  balance to sweep rounding dust.
- Zeroes the member share, marks the member Exited, and adds the weight to
  `claimed_weight_bps`.

#### `cancel_dissolution()`

- Only the proposer, only before execution.
- Closes the proposal PDA and returns rent to the proposer.

### 5.7 State transitions

```text
Asset:
Funding --activate--> Active --request_buyout--> Buyout --settle--> Active
   |                                  |                                |
   +----------------------------------+--------------------------------+
                                      +--cancel--> Active
Active --execute_dissolution--> Dissolved

Member:
Active --request_buyout--> Exiting --settle--> Exited
   ^                           |
   +--------cancel-------------+

Buyout:
Committing --reveal (first)--> Revealing --settle--> Settled
    |                              |
    +----------cancel-------------+--> Cancelled

Bid:
Committed --reveal--> Revealed --settle(winner)--> Won --refund--> Refunded
    |                    |                              |
    +----refund-----------+------------------------------+--> Refunded
```

### 5.8 Errors

| Error | Meaning |
|---|---|
| `InvalidShareAmount` | zero, overflow, or below minimum |
| `InsufficientShares` | creator cannot sell that many |
| `AssetNotFunding` / `AssetNotActive` | wrong state |
| `NotAMember` / `MemberNotActive` | signer lacks an active member PDA |
| `Unauthorized` | wrong authority/seller/bidder |
| `InvalidMint` / `InvalidTokenAccount` | token substitution |
| `BuyoutNotStarted` / `BuyoutClosed` | timing |
| `BidTooLow` / `BidExceedsEscrow` | bid validation |
| `InvalidCommitment` | hash mismatch |
| `AlreadyRevealed` / `AlreadyApproved` | replay |
| `ExpenseTooLarge` / `ExpenseAlreadyPaid` | expense validation |
| `MathOverflow` | checked arithmetic |
| `InvalidDeadline` | windows too short |
| `NoHighestBid` | settle without bids |
| `DissolutionNotApproved` | approval weight is not above 50 percent |
| `DissolutionAlreadyExecuted` | title has already moved |
| `DissolutionNotExecuted` | claim before the title transfer |
| `InvalidTitleRecipient` / `InvalidTitleAccount` | recipient or token account mismatch |

### 5.9 Security invariants

1. `sum(Member.share_bps) == 10_000` for every asset at all times.
2. The title mint supply is exactly 1 and its token account is owned by the Asset PDA.
3. Only the Asset PDA can move the title token or the USDC vault.
4. Only an active member can propose/approve expenses; approval weight > 50% is required.
5. A seller cannot bid on their own buyout.
6. A bid's revealed amount is ≤ its escrowed amount and ≥ the reserve.
7. The winning bid is the highest revealed bid at settlement.
8. A bid can be refunded at most once; closing the PDA prevents replay.
9. Deadlines are enforced with `Clock::unix_timestamp`; no early settlement.
10. Token accounts are validated for mint, owner, and token program.
11. All arithmetic uses checked ops and u128 for multiplication.
12. The asset authority cannot change shares or value after activation.
13. Rent-exempt accounts; close unused accounts to return rent.
14. The program is upgradeable by a devnet authority; the README states this.
15. Dissolution executes only with approval weight > 50 percent and an Active asset.
16. The title recipient is stored at proposal time and checked against the recipient token
    account authority at execution.
17. A member can claim dissolution proceeds once; the member status and zero share prevent
    replay, and the final claim cannot exceed the vault balance.

### 5.10 Attack surface review

| Attack | Mitigation |
|---|---|
| Fake asset/member accounts | Anchor `Account<T>` owner + discriminator + PDA seeds |
| Share inflation | Checked sums; creator share checks; total 10,000 |
| Unauthorized expense | Member PDA signer + approval weight > 50% + vault balance |
| Token mint substitution | `payment_mint` stored; token accounts validated |
| Bid escrow theft | Bid PDA owns vault; only bidder can refund; winner only on settle |
| Reveal omission | Unrevealed bids refund after deadline; highest revealed wins |
| Bid sniping | Commit-reveal: bids hidden until commit deadline |
| Seller lowball | Reserve price set by seller; no bid below reserve |
| Buyer collusion | Reserve + open member participation; external bidders future |
| Double settle | Buyout status check; bid status check |
| Reinitialization | `init` constraints; no `init_if_needed` |
| Arithmetic overflow | `checked_*`; u128 intermediates |
| Rent griefing | Fixed account sizes; close instructions |
| Authority abuse | Authority can only update metadata/activate; no fund withdrawal |
| Upgrade authority | Devnet only; documented; future multisig |

## 6. Frontend architecture

### 6.1 Stack

- Next.js 16 (App Router), React 19, TypeScript.
- Tailwind CSS 4 for the design system.
- `@solana/kit` 8 + `@solana/kit-plugin-rpc` + `@solana/kit-plugin-wallet` + `@solana/react`.
- `@solana-program/token` and `@solana-program/system` for instructions.
- Anchor IDL coders for program instruction/account encoding. If the Anchor TS client is
  incompatible with Kit, use a small hand-written Borsh codec. The IDL remains the source of
  truth.
- `swr` for data fetching/caching (peer of `@solana/react`).
- `lucide-react` for icons (restrained).
- No UI component library that imposes a generic look; build custom components.

### 6.2 Client architecture

```text
lib/
  solana/
    client.ts          # Kit client, RPC, wallet plugin
    program.ts         # program ID, IDL, coders, PDA helpers
    instructions.ts    # createAsset, joinAsset, requestBuyout, etc.
    accounts.ts        # decode Asset/Member/Buyout/Bid/Expense
    token.ts           # ATA helpers, devUSDC mint
    demo.ts            # demo keypairs, role switcher, airdrop/funding helpers
  format.ts            # USDC, bps, dates, addresses
  constants.ts
components/
  ui/                  # Button, Card, Badge, Modal, Tabs, Toast, Skeleton, EmptyState
  asset/               # ShareRing, MemberList, AssetHeader, VaultCard, ExpenseList
  buyout/              # BuyoutPanel, BidForm, Countdown, BidStatus
  layout/              # AppShell, Sidebar, MobileNav, WalletButton
app/
  page.tsx             # landing
  app/                 # dashboard, create, asset, join, activity
```

### 6.3 Wallet and demo modes

**Real wallet mode:** Wallet Standard discovery via `@solana/kit-plugin-wallet`. Connect
Phantom/Solflare/Backpack. Show address, network, disconnect. Check
`supportedTransactionVersions`; use v0 if v1 is unsupported.

**Demo mode:** A clearly labeled "Devnet demo" toggle. Three local keypairs (stored in
`.demo-keys.json` locally, not committed) represent Alex, Sam, and Riley. The UI lets the
presenter switch roles and sign transactions. This is real on-chain activity, not mock data.
The banner says: "Demo identities are devnet-only. Never use for real funds."

### 6.4 Data flow

1. On load, fetch the asset list via `getProgramAccounts` filtered by the Asset discriminator.
2. For an asset, fetch Asset, Member accounts (memcmp on asset), Buyout accounts (memcmp on
   asset), and Expense accounts (memcmp on asset).
3. For an active buyout, fetch Bid accounts (memcmp on buyout) and the connected user's Bid.
4. Subscribe to account changes for the asset and the user's member/bid via websockets.
5. After a transaction confirms, refetch the relevant accounts and signatures.
6. Activity: `getSignaturesForAddress(asset)` then `getTransaction` for each signature,
   decode the instruction name from the program IDL; display time, signer, instruction, and
   explorer link.

### 6.5 Transaction lifecycle

1. Build instruction(s) with Kit.
2. Simulate with `simulateTransaction` (sigVerify false, replaceRecentBlockhash true).
3. If simulation fails, show the program error and do not ask for signature.
4. Send via wallet or demo signer.
5. Show "Confirming" toast with signature.
6. Wait for confirmation; show "Confirmed" with explorer link.
7. Refetch accounts; update UI.
8. On failure, show the error and a retry action.

### 6.6 Visual system

- **Palette:** mineral paper `#E8E9E3`, ink `#101413`, oxblood signal `#6F2431`, cool
  sand `#D9DDD6`, muted `#68716B`, line `#CDD2CC`.
- **Type:** `Fraunces` (display), `Inter` (UI and tabular figures). Two families only.
- **Layout:** top utility bar, registry rail, document-like asset folio, persistent exit
  market. Hairline rules, plain tables, square corners (2-4px), no gradients, no glow, no
  glassmorphism.
- **Status:** typographic labels only. No colored pills, dots, progress rings, or decorative
  indicators.
- **Imagery:** one strong photo per asset. Use local images with attribution. No animated
  backgrounds.
- **Motion:** only functional transitions and countdown ticks; no confetti.
- **Data display:** numbers use tabular figures; shares as percentages with one decimal;
  USDC amounts with 2 decimals; addresses truncated with copy.
- **Empty states:** a typographic note and a clear CTA, not an illustration.
- **Error states:** plain language, what happened, what to do next, error code in a details
  disclosure.

## 7. Backend architecture

None required for the MVP. The app talks directly to Solana RPC and the program. This is a
feature: no custodial backend, no fake database. A future production system could add:

- an indexer (Helius webhooks / Yellowstone) for fast activity feeds;
- email/Telegram notifications for buyout deadlines;
- a legal-wrapper partner for title transfer;
- a keeper for deadline settlement and refund reminders.

## 8. Testing strategy

### 8.1 Program tests

Use Anchor's test framework with LiteSVM if available; otherwise `anchor test` with the
local validator. Tests:

1. `create_asset` initializes asset, title mint, vaults, creator member; supply 1.
2. `join_asset` transfers USDC, updates shares, rejects oversell and non-funding states.
3. `activate_asset` requires 2 members and creator minimum.
4. `request_buyout` locks shares and sets deadlines; rejects non-members and wrong states.
5. `commit_bid` escrows USDC, rejects seller and low escrow; creates bid vault.
6. `reveal_bid` verifies hash, rejects early/late/wrong amount; updates highest.
7. `settle_buyout` pays seller minus fee, transfers shares, updates authority if needed.
8. `settle_buyout` with no valid bids cancels and unlocks seller.
9. `refund_bid` refunds losing/unrevealed bids and closes accounts; rejects double refund.
10. Expense propose/approve: weighted approvals, payout, double-approval rejection.
11. Arithmetic edge cases: 1 bps, 9,999 bps, max amounts.
12. Unauthorized signer/account substitution tests.

### 8.2 Client tests

- Unit tests for bps/USDC formatting and PDA derivation.
- Integration script that runs the full lifecycle on devnet and prints signatures.
- Manual UI test with Phantom and demo mode.

### 8.3 Security review

- Run `cargo clippy`, `anchor build`, and a manual checklist against `security.md`.
- Do not claim an audit. Document known limitations.

## 9. Deployment strategy

1. Install Solana CLI 4.1.2 and Anchor 1.2.2 (done/verify).
2. `anchor init tandem` in the workspace; configure `Anchor.toml` for devnet.
3. Build the program; fix all warnings/errors.
4. Create a devnet deploy keypair (not committed).
5. `solana airdrop` devnet SOL; if rate-limited, use a faucet.
6. `anchor deploy --provider.cluster devnet`.
7. Create the devUSDC mint and treasury token account.
8. Initialize the program config.
9. Run the seed script to create the demo asset, members, vault, and one expense.
10. Deploy the frontend to Vercel (or run locally for the demo). Provide a live link if
    deployment succeeds; otherwise document the local command.
11. Record the demo with real signatures; include them in the README.

## 10. Demo script (under 3 minutes)

1. **0:00-0:20 - Problem.** A camper van, three friends, one wants out. The group chat is not
   a market. The title is in one person's name.
2. **0:20-0:40 - Product.** Tandem holds the title NFT and the money, tracks shares, and lets
   any owner exit through a sealed-bid buyout.
3. **0:40-1:05 - The asset.** Show the live asset: 1974 VW Westfalia, 3 owners, 40/30/30,
   3,000 devUSDC value, 240 devUSDC maintenance vault, one paid repair expense. Point to the
   title NFT and program ID.
4. **1:05-1:35 - Exit request.** As Alex, request an exit with a 1,100 devUSDC reserve. Show
   the countdown and the locked share.
5. **1:35-2:15 - Sealed bids.** As Sam, commit 1,250 devUSDC (escrowed). As Riley, commit
   1,400 devUSDC. Reveal both. Show that the amounts were hidden until reveal.
6. **2:15-2:40 - Settlement.** Settle. Alex receives 1,386 devUSDC (1% fee). Riley's share
   becomes 60%; Sam 30%; Alex 0%. Show the updated ring and the explorer links.
7. **2:40-3:00 - Why Solana / close.** "The auction, escrow, and title transfer settle in
   seconds for pennies. Tandem is the exit layer for co-ownership: campers today, homes,
   boats, and equipment next."

## 11. Risks and mitigations

| Risk | Likelihood | Mitigation |
|---|---|---|
| Solana/Anchor toolchain incompatibility | Medium | Pin 4.1.2 / 1.2.2; fall back to 0.32.3 if build fails |
| Kit + Anchor coder integration friction | Medium | Use Anchor IDL + `@anchor-lang/core` coders; fallback to web3.js v1 |
| Devnet airdrop/RPC flakiness | Medium | Dedicated RPC, pre-fund 3 demo wallets, retry/faucet |
| Multi-wallet demo friction | High | Built-in demo role switcher with local keypairs |
| Buyout demo timing | Medium | 60s commit / 60s reveal; edit waiting in video; pre-seed bids if needed |
| Scope creep (expenses, dissolve) | High | Ship the buyout vertical slice first; expenses only if time |
| Legal claims | Medium | Position as economic ownership + title NFT; legal wrapper future; no securities claims |
| Security bugs | Medium | Typed accounts, checks, tests, manual review; no audit claim |

## 12. Milestones

1. **M0 - Toolchain and scaffold** (30 min): Solana/Anchor installed, `anchor init`, Next.js
   app, git init, docs.
2. **M1 - Program core** (2 h): Config, Asset, Member, create/join/activate; build; tests.
3. **M2 - Buyout core** (2 h): request/commit/reveal/settle/refund; tests.
4. **M3 - Expenses** (45 min): deposit/propose/approve; tests.
5. **M4 - Devnet deploy + seed** (45 min): deploy, mint devUSDC, demo asset.
6. **M5 - Frontend shell + design system** (1.5 h): landing, app shell, wallet/demo mode.
7. **M6 - Asset/create/join flows** (2 h): reads, transactions, states.
8. **M7 - Buyout UI** (1.5 h): countdown, commit/reveal/settle, toasts.
9. **M8 - Polish + README + demo** (1.5 h): responsive, empty/error states, docs, video
   script.

Total: ~12 hours of estimated work; the critical path is program + buyout + deploy. If time
is tighter, cut expenses and activity indexing, not the buyout vertical slice.

## 13. What we will not claim

- No security audit.
- No mainnet deployment.
- No real legal title transfer.
- No real users or revenue.
- No fabricated transaction signatures or addresses.

All deployment addresses and signatures in the README will come from actual devnet
transactions.

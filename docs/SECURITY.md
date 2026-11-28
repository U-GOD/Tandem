# Tandem Security Review

Status: devnet prototype. **No independent security audit has been performed.**
This document is an internal threat model and checklist, not an audit report.

## 1. Trust boundaries

| Trusted | Untrusted |
|---|---|
| The deployed program bytes and upgrade authority | Every account passed into an instruction |
| The SPL Token program | Every instruction argument |
| The Solana runtime clock and rent rules | Transaction ordering and account substitution |
| The configured RPC for reads | Token mints, token accounts, and payees supplied by users |
| The devnet deploy wallet | Demo keys and browser storage |

The program assumes an attacker controls every account and argument. It uses
Anchor typed accounts, PDA seeds, `has_one` constraints, signer checks, token
account mint/owner checks, and status guards.

## 2. Assets and privileges

| Asset | Who can move it | Guard |
|---|---|---|
| Title NFT | Asset PDA only | `title_vault` authority = Asset PDA; mint supply 1 |
| Maintenance USDC | Asset PDA via expense approval | approval weight > 50%; vault balance check |
| Bid escrow | Bid PDA via settle/refund | bid status + deadline checks; one refund |
| Share cap table | Program only | `sum(share_bps) == 10_000`; no arbitrary share writes |
| Buyout state | Program only | status/deadline checks; seller cannot bid |
| Metadata | Asset authority | `has_one = authority`; no fund withdrawal |
| Dissolution title | Program only until execution | approval weight > 50%; recipient token account checked against the proposal |
| Dissolution vault | Asset PDA | snapshot + claimed weight; one claim per active member |
| Config | Admin at initialization; admin can pause new deals | singleton PDA; fee capped at 10%; pause cannot move funds |

## 3. Attack surface

### 3.1 Account substitution and fake accounts

**Attack:** Pass a fake `Asset`, `Member`, `Buyout`, or `Bid` account with the
same data layout.

**Mitigation:** Anchor `Account<T>` checks program ownership and the 8-byte
discriminator. PDAs are derived from the expected seeds. `has_one` constraints
tie accounts together (`Member.asset`, `Expense.asset`, `Buyout.asset`,
`Bid.buyout`, etc.). Token accounts are validated with `token::mint` and
`token::authority`.

### 3.2 Missing signer checks

**Attack:** Call a member-only instruction with the member's address but without
their signature.

**Mitigation:** Member actions use `Signer<'info>` and derive the `Member` PDA
from the signer's key. The seller must sign `request_buyout` and
`cancel_buyout`; the bidder must sign `commit_bid`, `reveal_bid`, and
`refund_bid`; the authority must sign metadata/activation.

### 3.3 PDA sharing / cross-asset confusion

**Attack:** Reuse a member or vault from another asset.

**Mitigation:** Every per-asset PDA includes the asset key. The `Asset` itself is
derived from `[b"asset", creator, asset_nonce]`. The title mint is derived from
`[b"title_mint", asset]`. Vaults are derived from the asset. The program checks
`asset.usdc_vault`/`asset.title_vault` addresses where relevant.

### 3.4 Share inflation / cap table corruption

**Attack:** Create shares out of thin air, sell more than the creator owns, or
overflow the share sum.

**Mitigation:** `create_asset` initializes the creator with 10,000 bps.
`join_asset` subtracts from the creator and adds to the buyer; it rejects
overselling and enforces the 1,000 bps creator minimum. `settle_buyout` adds the
seller's share to the winner and zeroes the seller. `checked_add`/`checked_sub`
and u128 intermediates prevent overflow. No instruction writes shares
arbitrarily.

### 3.5 Token mint substitution

**Attack:** Pass a different SPL mint or a token account owned by the attacker.

**Mitigation:** `Config.treasury_mint` is the single payment mint. `create_asset`
rejects other mints. Every payment token account is constrained by
`token::mint = asset.payment_mint` and the expected authority. The title vault is
constrained to the asset's title mint.

### 3.6 Bid escrow theft

**Attack:** Refund someone else's bid, settle twice, or drain a bid vault.

**Mitigation:** The `Bid` PDA owns its vault. `refund_bid` requires the bidder's
signature and the bid's `bidder` field. The bid status and buyout status guard
the refund. `settle_buyout` requires the winning bid, the winner's member
account, and the highest bidder stored on the buyout. A settled buyout cannot be
settled again. Closing the bid account prevents replay.

### 3.7 Commit-reveal manipulation

**Attack:** Front-run a bid, reveal a different amount, reveal after the
deadline, or reveal twice.

**Mitigation:** The commitment is
`sha256("tandem-bid-v1" || amount_le || salt || bidder || buyout)`. The program
stores the hash and escrow at commit time. Reveal is only allowed after the
commit deadline and before the reveal deadline. The revealed amount must be ≥
reserve and ≤ escrow. The bid status prevents double reveals. The bidder cannot
change the commitment.

**Residual risk:** A bidder can commit and never reveal; their escrow is locked
until the reveal deadline and then refundable. This is a self-inflicted cost and
does not block other bidders. A bidder can reveal late in the reveal window; the
highest revealed bid is still the highest valid bid.

### 3.8 Seller self-dealing

**Attack:** The seller bids on their own buyout to set a price or grief the
auction.

**Mitigation:** `commit_bid` rejects `bidder == buyout.seller`. The seller's
share is locked and their member status is `Exiting`, so they cannot approve
expenses or join.

### 3.9 Lowball / collusion

**Attack:** Remaining owners collude to bid below fair value.

**Mitigation:** The seller sets a reserve. If no bid meets the reserve, the
buyout expires and the seller keeps the share. The seller can lower the reserve
in a new buyout or pursue an external sale (future work). The auction is among
co-owners in the MVP; external bidders are a future extension.

**Residual risk:** A wealthy co-owner can outbid others and consolidate. This is
a market outcome, not a program bug. A production version could add pro-rata
matching, ownership caps, or external bidders.

### 3.10 Unauthorized expenses

**Attack:** Propose a large expense to an attacker payee, approve it with a
minority, or double-pay.

**Mitigation:** Only active members can propose/approve. The expense amount must
fit the vault. Approval weight is the sum of approver shares; payment requires
> 5,000 bps. Each member can approve once. The expense status changes to `Paid`
after payment; a second approval fails.

**Residual risk:** Approval weight is snapshotted when each member approves. If a
member later exits via buyout, their earlier approval remains counted. For the
MVP's small groups and short windows this is acceptable; a production version
should recompute weight at payment time using the approvers' current member
accounts.

### 3.11 Reentrancy-like cross-program assumptions

**Attack:** A malicious token program or CPI callee changes state during a
transfer.

**Mitigation:** The program validates `Program<Token>` (the canonical SPL Token
program), not an arbitrary program ID. It does not call user-supplied programs.
State changes are ordered after token CPIs where practical. Anchor's account
borrow rules prevent aliasing the same account as mutable twice.

### 3.12 Arithmetic and decimals

**Attack:** Overflow, underflow, or decimal mismatch.

**Mitigation:** Amounts are `u64` base units. Multiplication uses `u128` and
checked conversion. Shares are `u16` bps with a 10,000 denominator. The payment
mint is fixed in `Config`; the UI formats with the mint's decimals. The MVP uses
a 6-decimal devUSDC mint; the program itself does not assume 6 decimals for
transfers, only the UI does.

### 3.13 Denial of service / griefing

**Attack:** Spam buyouts, bids, or expenses; lock accounts; drain rent.

**Mitigation:** Buyout index increments, one bid per member per buyout, expense
index increments, fixed account sizes, and rent-exempt initialization. A buyout
requires the seller's signature, so spam costs the seller. A bid requires escrow,
so spam costs the bidder. Expenses require a member and vault balance.

### 3.14 Deadline manipulation

**Attack:** Settle early, reveal late, or exploit clock drift.

**Mitigation:** `Clock::unix_timestamp` is the Solana runtime clock. Windows are
validated to be at least 30 seconds and at most 7 days. The UI uses the same
clock source from the chain; local countdowns are display-only. The program
re-checks every deadline.

### 3.15 Upgrade authority

**Risk:** The devnet deploy wallet can upgrade the program.

**Mitigation (current):** Devnet only; the authority is documented. **Future:**
move the upgrade authority to a multisig, publish reproducible builds, and add a
timelock.

### 3.16 Demo keys

**Risk:** `app/public/demo-keys.json` contains secret keys for Alex, Sam, and
Riley. They hold only devnet/localnet assets.

**Mitigation:** The file is gitignored and generated by the seed script. The UI
labels demo mode. Never use these keys for real funds. For a production
deployment, remove the file and use Wallet Standard.

### 3.17 RPC and frontend trust

**Risk:** A malicious RPC can return stale or False account data.

**Mitigation:** The program validates all state transitions on-chain. The
frontend treats account data as display data and re-fetches after transactions.
A production app should use a dedicated RPC with integrity monitoring and
cross-check critical reads.

### 3.18 Dissolution abuse

**Attack:** Execute a dissolution without majority approval, substitute the title
recipient, claim the vault twice, or leave the vault drainable after execution.

**Mitigation:** The proposal stores the recipient and the approval weight.
`execute_dissolution` requires `approval_weight_bps > 5_000`, the asset to be
Active, and the recipient token account authority to match the stored recipient.
The title NFT is transferred by the Asset PDA, so the recipient cannot take the
vault with the title. `claim_dissolution_proceeds` requires an Active member, a
positive share, and the asset to be Dissolved. The member share is zeroed and the
member status becomes Exited after the claim, so a replay fails. The final claim
sends the remaining vault balance, sweeping rounding dust. Deposits, expenses,
and buyouts are closed once the asset is Dissolved.

**Residual risk:** A proposer can cancel a proposal after others approve it. The
cancel path only closes the proposal PDA and does not move funds; another member
can open a new proposal. Dissolution requires majority cooperation, so a group
that cannot reach 50 percent remains in its current state.

## 4. Invariants to test

1. `sum(Member.share_bps) == 10_000` per asset.
2. Title mint supply == 1; title vault owner == Asset PDA.
3. USDC vault owner == Asset PDA; mint == `asset.payment_mint`.
4. Bid vault owner == Bid PDA; mint == `asset.payment_mint`.
5. Only the seller can request/cancel their buyout.
6. Seller cannot bid.
7. Reveal amount ≥ reserve and ≤ escrow.
8. Highest revealed bid wins; no higher revealed bid is omitted at settlement.
9. A bid can be refunded at most once.
10. Expense payment requires > 50% approval weight and sufficient vault balance.
11. Settlement cannot occur before the reveal deadline.
12. Double settlement/reveal/approval fails.
13. Dissolution executes only with approval weight > 50% and an Active asset.
14. The title recipient at execution matches the proposal and owns the recipient token account.
15. A member can claim dissolution proceeds once; the final claim leaves no vault balance.

## 5. Test coverage

`tests/e2e.ts` covers the happy path and several adversarial cases:

- seller self-bid rejection;
- double reveal rejection;
- double settle rejection;
- share conservation across create/join/settle;
- fee and seller proceeds;
- losing and unused escrow refunds;
- expense approval weight and payout;
- dissolution proposal by a minority owner;
- execution rejection below the approval threshold;
- majority approval, title transfer, and vault snapshot;
- pro-rata claims, full claim weight, double-claim rejection;
- deposit rejection after dissolution.

`tests/seed.ts` exercises the same instructions in a realistic three-owner setup.

The UI buyout flow was driven with Playwright: request, two commits, two reveals,
settlement, and cap-table update, with zero console errors. The UI dissolution
flow was driven separately: propose, approve, execute, and three claims, with
zero console errors.

**Not covered yet:** fuzzing, property-based tests, LiteSVM/Mollusk unit tests,
mainnet-fork tests, formal verification, and an independent audit.

## 6. Known limitations

- No audit.
- Upgradeable devnet program.
- Physical title is off-chain; the NFT is a digital deed.
- Only existing co-owners can bid; no external bidders.
- No partial exits or share transfers outside the buyout.
- Dissolution requires majority cooperation; there is no forced sale.
- Unclaimed vault balances remain claimable; there is no admin sweep.
- Expense approval weight snapshot issue described above.
- Demo keys are custodial devnet keys.
- No on-chain governance for fees or upgrades.
- The UI assumes a 6-decimal payment mint for display.

## 7. Responsible disclosure

This is a hackathon prototype. Do not use it to custody real funds. If you find a
bug, open an issue in the repository rather than exploiting it.

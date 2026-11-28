# Tandem Demo Script

Target length: **2:45**. Hard limit: 3:00.

## Pre-demo checklist

- [ ] Program deployed to the cluster you will record on (devnet preferred).
- [ ] `tests/seed.ts` completed; asset is `Active` with Alex 40%, Sam 30%,
      Riley 30%.
- [ ] Maintenance vault shows 200 devUSDC (240 deposited − 40 repair paid).
- [ ] The repair expense is `Paid` with 70% approval weight.
- [ ] Frontend running with `npm run build && npm run start` (no dev indicator).
- [ ] Browser at 1440×900 or 1920×1080, 100% zoom, clean profile.
- [ ] Demo mode works: Connect → Use devnet demo identities → Alex selected.
- [ ] A second tab open on the program's Explorer page (optional cutaway).
- [ ] Screen recorder at 1080p/30fps; microphone checked.
- [ ] A clean backup recording of the same flow exists.

## Before recording (setup, not in the video)

1. Start the cluster and deploy the program.
2. Run the seed script.
3. Start the app and open `/app`.
4. Connect demo identities and confirm the asset page loads.
5. Leave the dashboard open. Do not open the Exit tab yet.

## Script

### 0:00–0:20 — The problem

**Visual:** Landing page hero, slow push-in on the Airstream photo.

**Voiceover:**

> Three friends bought a camper together. Two years later, one wants out.
> The title is in one person's name. The money is in a group chat. Nobody
> agrees on the price. So the camper sits, and the friendship pays for it.
>
> This is the exit problem in co-ownership.

### 0:20–0:35 — The product

**Visual:** Scroll to the "Co-ownership is easy to start. Hard to leave."
section, then to "Three steps to a cleaner shared asset."

**Voiceover:**

> Tandem is the exit layer for co-ownership. A neutral on-chain cap table, a
> program-held title, a shared maintenance fund, and a fair exit that does not
> require unanimous consent.

### 0:35–1:00 — The live asset

**Visual:** Open `/app`, demo mode as Alex, click the Airstream card. Show the
asset header, ownership ring, cap table, vault, and paid repair expense.

**Voiceover:**

> This is a real tandem on Solana. Three owners: Alex 40, Sam 30, Riley 30.
> The title NFT is held by the program vault. The maintenance fund holds 200
> devUSDC. A 40-devUSDC repair was approved by 70% of the shares and paid
> on-chain.

**On-screen text (optional):** `3,000 devUSDC stated value · 3 owners · 200 devUSDC vault`

### 1:00–1:20 — Request the exit

**Visual:** Click **Exit** tab. Set reserve to `1,100`, commit window `60`,
reveal window `60`. Click **Open sealed-bid exit**. Show the toast and the
"Sealed bids are open" panel.

**Voiceover:**

> Alex wants out. He sets a reserve of 1,100 devUSDC and opens a sealed-bid
> window. His 40% share is locked. The program is now the auction house.

### 1:20–1:50 — Sealed bids

**Visual:** Switch role to **Sam**. Enter `1,250`, click **Commit**. Show the
"Your sealed bid is committed" state and the escrow. Switch to **Riley**, enter
`1,400`, commit. Show both commitments in the bid book without amounts.

**Voiceover:**

> Sam and Riley bid privately. The amounts are hashed and the full bids are
> escrowed in the program. Nobody can see the other bid, so nobody can snipe
> the auction or lowball in public.

**On-screen text (optional):** `commitment = sha256(amount || salt || bidder || buyout)`

### 1:50–2:20 — Reveal and settle

**Visual:** Wait for the commit countdown (cut the wait in editing). Switch to
Sam, reveal. Switch to Riley, reveal. Show the highest bid `1,400`. Wait for the
reveal countdown (cut). Click **Settle buyout**. Show "Share transferred."

**Voiceover:**

> After the commit window, the bids are revealed and verified against the
> commitments. Riley wins at 1,400. Settlement pays Alex 1,386 after the 1%
> fee, transfers the 40% share to Riley, and updates the cap table atomically.

**Visual:** Switch to Overview. Show Riley 70%, Sam 30%, Alex Exited. Show the
settlement toast with the Explorer link.

### 2:20–2:40 — Why Solana

**Visual:** Cut to the program's Explorer page or the landing "Protocol"
section. Highlight the program ID and the title mint.

**Voiceover:**

> The auction, escrow, and share transfer settled in seconds for a fraction of
> a cent. The title never left the program vault. That is only practical on a
> chain with fast finality and low fees.

### 2:40–3:00 — Close

**Visual:** Landing page, then the GitHub README.

**Voiceover:**

> Tandem is the exit layer for co-ownership. Start with a camper. The same
> primitive works for cars, boats, cabins, equipment, and any asset worth
> owning together. Own the asset. Keep the friendship.

## Required transactions

The recorded flow should include:

1. `request_buyout` (Alex)
2. `commit_bid` (Sam)
3. `commit_bid` (Riley)
4. `reveal_bid` (Sam)
5. `reveal_bid` (Riley)
6. `settle_buyout` (any wallet)
7. optional: `refund_bid` (Sam, losing bid)

All signatures are visible in the app toasts and the Explorer links. Do not
fabricate or edit signatures.

## Recording sequence

1. Landing page (10s of B-roll, no cursor).
2. Dashboard → asset overview (cursor moves deliberately).
3. Exit request.
4. Sam commit.
5. Riley commit.
6. Reveal (cut the 60s wait).
7. Settle.
8. Overview after settlement.
9. Explorer cutaway.
10. Landing close.

## Fallback plan

- **RPC failure:** Switch `NEXT_PUBLIC_SOLANA_RPC_URL` to a dedicated devnet RPC
  (Helius/QuickNode) and reload. Have a backup recording of the full flow.
- **Devnet instability:** Record on a local validator with the same program and
  UI. Label the network in the video only if the UI shows it; do not claim devnet
  if you recorded localnet. The final submission should also include the devnet
  deployment address and a devnet signature.
- **Auction timing:** Use 60s/60s windows, then cut the waits in editing. The
  video must stay under 3 minutes.
- **Wallet failure:** Use demo identities; they sign real transactions. Do not
  switch to fake data.
- **Program failure:** Do not record a broken flow. Fix the program and reseed;
  the local e2e must pass first.

## What not to do

- Do not show fake balances, fake transactions, or a mock asset.
- Do not claim an audit.
- Do not show mainnet funds.
- Do not use a public RPC for the live demo if it is rate-limited.
- Do not leave the Next.js dev indicator in the recording.

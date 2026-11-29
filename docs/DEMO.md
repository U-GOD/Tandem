# Tandem Demo Script

Target length: 2:50. Hard limit: 3:00.

## Pre-demo checklist

- [ ] Program deployed to devnet at
      `HyASuMve8qLDqzgB42qAafskMX14NBWZRMf1atTEmtpe`.
- [ ] `tests/seed.ts` completed on devnet. The live demo asset is
      `ExfokZFHJAgLxE3fUH5eEJu7dJtVw39KoN2JAmJhy2bQ`. It is Active with Alex
      40%, Sam 30%, Riley 30%.
- [ ] The maintenance vault shows 200 devUSDC. The repair expense is Paid.
- [ ] Frontend running with `npm run build && npm run start`. The dev indicator
      should not appear.
- [ ] Browser at 1440x900 or 1920x1080, 100% zoom, clean profile.
- [ ] The public app is live at https://tandem-coral-three.vercel.app/app.
      The recording uses the local devnet build with demo identities so the
      transaction flow can be shown without a browser wallet extension.
- [ ] Demo mode works. The wallet chip in the top right shows Alex.
- [ ] A second tab is open on the program Explorer page for the optional
      cutaway.
- [ ] Screen recorder at 1080p and 30fps. Microphone checked.
- [ ] A clean backup recording of the same flow exists.

## Before recording

1. Start the cluster and deploy the program.
2. Run the seed script.
3. Start the app and open `/app`.
4. Connect demo identities and confirm the asset page loads.
5. Leave the registry page open. Do not open the exit form yet.

## The interface

The app is a registry, not a dashboard.

- The left rail lists the tandems and your share.
- The center is the asset folio: title, cap table, maintenance, deed, record.
- The right rail is the exit market. It is always visible on desktop. On mobile
  it moves directly below the asset header.
- Every exit action opens a confirmation dialog before the wallet signs.

## Script

### 0:00 to 0:20 - The problem

**Visual:** Landing page hero, slow push-in on the Airstream photo.

**Voiceover:**

> Three friends bought a camper together. Two years later, one wants out.
> The title is in one person's name. The money is in a group chat. Nobody
> agrees on the price. So the camper sits, and the friendship pays for it.
>
> This is the exit problem in co-ownership.

### 0:20 to 0:35 - The product

**Visual:** Scroll to the case file and mechanism sections.

**Voiceover:**

> Tandem is a working registry for shared assets. A program-held title, a clear
> cap table, a maintenance vault, and a sealed-bid exit that does not require
> unanimous consent.

### 0:35 to 1:00 - The live folio

**Visual:** Open `/app`. Demo mode as Alex. Click the Airstream in the registry
table. Show the asset header, cap-table summary, maintenance ledger, dissolution
section, and the exit market rail.

**Voiceover:**

> This is a real tandem on Solana devnet. Three owners: Alex 40, Sam 30, Riley
> 30. The title NFT is held by the program vault. The maintenance vault holds
> 200 devUSDC. A 40-devUSDC repair was approved by 70% of the shares and paid
> on-chain.

**On-screen text (optional):** `3,000 devUSDC stated value / 3 owners / 200 devUSDC vault`

### 1:00 to 1:20 - Open the exit

**Visual:** In the right rail, set the reserve to `1,100`, commit window `60`,
reveal window `60`. Click **Open exit market**. Confirm the summary dialog. Show
the "Sealed bids are open" state and the commit countdown.

**Voiceover:**

> Alex wants out. He sets a reserve of 1,100 devUSDC and opens a sealed-bid
> window. His 40% share is locked. The program is now the auction house.

### 1:20 to 1:50 - Sealed bids

**Visual:** Open the wallet chip, choose Sam. Enter `1,250`, click **Seal bid**,
and confirm the escrow dialog. Open the chip, choose Riley. Enter `1,400`, click
**Seal bid**, and confirm. Show the bid book with both amounts marked Sealed.

**Voiceover:**

> Sam and Riley bid privately. The amounts are hashed and the full bids are
> escrowed by the program. Nobody can see the other bid, so nobody can snipe the
> auction or lowball in public.

**On-screen text (optional):** `commitment = sha256(amount || salt || bidder || buyout)`

### 1:50 to 2:20 - Reveal and settle

**Visual:** Cut the commit wait. Choose Sam and click **Reveal bid**. Confirm.
Choose Riley and reveal. Show the highest bid at 1,400. Cut the reveal wait.
Click **Settle buyout** and confirm.

**Voiceover:**

> After the commit window, the bids are revealed and checked against the
> commitments. Riley wins at 1,400. Settlement pays Alex 1,386 after the 1%
> fee, transfers the 40% share to Riley, and updates the cap table atomically.

**Visual:** Show "Share transferred." Then scroll to the cap table. Riley is at
70%, Sam at 30%, Alex is Exited. Show the settlement receipt and the Explorer
link.

### 2:20 to 2:37 - The other ending (optional)

**Visual:** Scroll to the dissolution section. If you recorded a proposal in
advance, show the approvals and the title recipient. Otherwise show the empty
state and the threshold copy.

**Voiceover:**

> A buyout is one ending. The other is dissolution. A majority can name a
> recipient for the title, move it out of the program vault, and let every owner
> claim their share of the maintenance fund. No orphaned title, no treasurer.

### 2:37 to 2:50 - Why Solana

**Visual:** Cut to the program Explorer page or the landing protocol section.

**Voiceover:**

> The auction, escrow, and share transfer settled in seconds for a fraction of
> a cent. That is only practical on a chain with fast finality and low fees.

### 2:50 to 3:00 - Close

**Visual:** Landing page, then the GitHub README.

**Voiceover:**

> Tandem is the exit layer for co-ownership. Start with a camper. The same
> primitive works for cars, boats, cabins, equipment, and any asset worth
> owning together. Own the asset. Keep the friendship.

## Required transactions

The recorded flow should include:

1. `request_buyout` by Alex
2. `commit_bid` by Sam
3. `commit_bid` by Riley
4. `reveal_bid` by Sam
5. `reveal_bid` by Riley
6. `settle_buyout` by any wallet
7. Optional: `refund_bid` by Sam
8. Optional: `propose_dissolution` by an active owner
9. Optional: `approve_dissolution` by a second owner
10. Optional: `execute_dissolution`
11. Optional: `claim_dissolution_proceeds`

All signatures are visible in the transaction receipts and Explorer links. Do
not fabricate or edit signatures.

## Recording sequence

1. Landing page, 10 seconds of B-roll, no cursor.
2. Registry table with the live asset.
3. Asset folio and exit market rail.
4. Open exit and confirm.
5. Sam seals a bid.
6. Riley seals a bid.
7. Reveal both bids, cutting the waits.
8. Settle.
9. Cap table after settlement.
10. Dissolution panel or Explorer cutaway.
11. Landing close.

## Fallback plan

- **RPC failure:** Switch `NEXT_PUBLIC_SOLANA_RPC_URL` to a dedicated devnet RPC
  and reload. Keep a backup recording of the full flow.
- **Devnet instability:** Record on a local validator with the same program and
  UI, then label the recording as local. The submission still includes the real
  devnet deployment address and signatures.
- **Timing:** Use 60 second windows, then cut the waits in editing. The video
  must stay under 3 minutes.
- **Wallet failure:** Use demo identities. They sign real transactions. Do not
  switch to fake data.
- **Program failure:** Do not record a broken flow. Run the local e2e test first.

## What not to do

- Do not show fake balances, fake transactions, or a mock asset.
- Do not claim an audit.
- Do not show mainnet funds.
- Do not use a public RPC for the live demo if it is rate-limited.
- Do not leave the Next.js dev indicator in the recording.

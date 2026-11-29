# Tandem

Tandem is a co-ownership protocol for expensive shared assets. Friends and families can co-own a camper, car, boat, cabin, or piece of equipment with a neutral on-chain cap table, a program-held title, a shared maintenance fund, and a fair exit.

The exit is the product. Any owner can request a buyout at a reserve price. The remaining owners submit sealed bids. The highest revealed bid wins, the seller is paid, and the share transfers in one Solana transaction. No unanimous consent. No lawyer for a $3,000 camper. No group chat negotiation.

Tandem also handles the ending where the group stops owning the asset together. A majority can dissolve the tandem, move the program-held title to a named recipient, and let every owner claim a pro-rata share of the maintenance vault.

![Landing page](docs/screenshots/landing.png)

## Live demo

The frontend is live at **https://tandem-coral-three.vercel.app/app**.

The program is on Solana devnet. The public app is wallet-only. Connect a Solana wallet on devnet to sign transactions. The demo identities used in the recording are not deployed to the public site.

## Status

- Live demo: https://tandem-coral-three.vercel.app/app
- Program ID: `HyASuMve8qLDqzgB42qAafskMX14NBWZRMf1atTEmtpe`
- Devnet deployment: live. Deploy signature `4kseGWhA9vNidGKXb5VA5CkpTKkVagmqvpFdHX8oUxJUGpbQeubELWxFi9KwX7xhKiDivK6HszQ9Pdp3FjUTF65x`
- Devnet demo asset: `ExfokZFHJAgLxE3fUH5eEJu7dJtVw39KoN2JAmJhy2bQ`
- Program surface: 21 instructions and 7 account types
- Program framework: Anchor 1.2.2 with the standard SPL Token program
- Frontend: Next.js 16, React 19, `@solana/kit` 8, Wallet Standard
- Local validator: full lifecycle verified, including buyout and dissolution
- Devnet seed: real asset, title mint, 40/30/30 cap table, maintenance vault, paid repair expense
- UI flows: buyout, registration, deposits, and dissolution verified with real local transactions
- Unit tests: 5 Rust tests for math, bounds, and bid commitments
- Security audit: none

## The problem

Co-ownership is easy to start and hard to leave.

A camper, a boat, or a cabin is often titled in one person's name. The money lives in a group chat or a spreadsheet. One owner wants out. The others disagree on the price. Nobody wants to force a sale, so the asset sits and the friendship absorbs the cost.

Existing co-ownership platforms validate the demand, but they centralize custody and dictate exit terms. A legal LLC with a buy-sell agreement works, but it costs more than most friend groups are willing to spend on a shared asset.

## The product

Tandem gives a small group three things:

1. A neutral on-chain cap table.
2. A title NFT held by the program, not by one owner.
3. A programmatic exit that turns a negotiation into a sealed-bid market.

Tandem is not a lending market or an AMM. It is a real-world asset ownership and settlement protocol. The DeFi-grade mechanics are the escrow, the sealed-bid auction, and atomic settlement.

### How a tandem works

```mermaid
flowchart LR
    A[Create the asset] --> B[Sell shares to co-owners]
    B --> C[Activate the tandem]
    C --> D[Any owner requests an exit]
    D --> E[Remaining owners commit sealed bids]
    E --> F[Reveal bids after the commit window]
    F --> G[Settle and update the cap table]
    C --> H[Members propose dissolution]
    H --> I[Majority approves]
    I --> J[Title moves to a named recipient]
    J --> K[Owners claim the vault pro rata]
```

![Registry](docs/screenshots/registry.png)

## Why Solana

The buyout has to settle in seconds. Co-owners will not wait a week for an exit, and they will not pay a large fee to move a small share.

Solana also makes the two-step commit and reveal practical. Each bidder signs a commitment, then a reveal, and the program settles the result atomically. The title NFT and the USDC escrow can live in program-owned accounts instead of a company account.

## Architecture

```mermaid
flowchart TB
    UI[Next.js app] -->|read accounts| RPC[Solana RPC]
    UI -->|sign transactions| W[Wallet or demo signer]
    W --> P[Tandem program]
    P --> T[SPL Token]
    P --> A[Asset PDA]
    A --> V[USDC maintenance vault]
    A --> N[Title NFT vault]
    P --> B[Buyout PDA]
    B --> E[Bid escrow PDAs]
```

The app has no backend. It reads accounts from the program and signs transactions in the browser. There is no custodian and no database.

### Accounts and PDAs

| Account | Seeds | Purpose |
|---|---|---|
| `Config` | `[b"config"]` | Admin, treasury, payment mint, fee in basis points, pause flag |
| `Asset` | `[b"asset", creator, asset_nonce]` | Cap table metadata, title mint, vaults, status, indices |
| `Member` | `[b"member", asset, owner]` | Share in basis points, contributed capital, status |
| `Buyout` | `[b"buyout", asset, buyout_index]` | Seller, reserve, deadlines, highest bid, status |
| `Bid` | `[b"bid", buyout, bidder]` | Commitment hash, escrow, revealed amount, status |
| `Expense` | `[b"expense", asset, expense_index]` | Payee, amount, approvals, status |
| `Dissolution` | `[b"dissolution", asset]` | Proposer, title recipient, approvals, vault snapshot, claim weight, executed flag |
| Title mint | `[b"title_mint", asset]` | Supply-1 SPL mint, authority is the Asset PDA |
| USDC vault | `[b"usdc_vault", asset]` | Maintenance fund, owner is the Asset PDA |
| Title vault | `[b"title_vault", asset]` | Holds the title NFT, owner is the Asset PDA |
| Bid vault | `[b"bid_vault", bid]` | Escrows one bid, owner is the Bid PDA |

The title mint is a PDA, not a client keypair. Asset creation needs one wallet signature, and the program keeps the mint authority. The program has no instruction that can mint a second title token.

### Instructions

| Instruction | Arguments | What it does |
|---|---|---|
| `initialize_config` | `fee_bps` | Creates the singleton config and treasury |
| `set_paused` | `paused` | Admin safety switch. It cannot move funds |
| `create_asset` | nonce, name, category, description, image URL, document hash, value, creator share | Creates the asset, title mint, vaults, and creator member. Mints one title token |
| `join_asset` | `shares_bps` | Transfers USDC to the creator and moves shares from the creator to the buyer |
| `activate_asset` | none | Requires two or more members and the creator minimum. Status becomes Active |
| `update_asset_metadata` | name, description, image, hash | Authority-only metadata update |
| `deposit_funds` | `amount` | Deposits devUSDC into the maintenance vault |
| `propose_expense` | amount, payee, category, receipt hash | Creates a pending expense |
| `approve_expense` | none | Adds approval weight and pays at more than 50 percent of shares |
| `request_buyout` | reserve, commit seconds, reveal seconds | Locks the seller share and opens the auction |
| `cancel_buyout` | none | Seller cancel when no bids exist |
| `commit_bid` | commitment, escrow amount | Creates a Bid PDA and vault, then escrows the bid |
| `reveal_bid` | amount, salt | Verifies the commitment and updates the highest bid |
| `settle_buyout` | none | Pays the seller minus fee, transfers shares, and settles |
| `expire_buyout` | none | Cancels after the reveal deadline when no valid bid exists |
| `refund_bid` | none | Returns losing, unrevealed, or unused escrow and closes accounts |
| `propose_dissolution` | `title_recipient` | Any active owner names a title recipient and opens a weighted vote |
| `approve_dissolution` | none | Adds the signer's share to the approval weight |
| `execute_dissolution` | none | At more than 50 percent approval, transfers the title NFT and snapshots the vault |
| `claim_dissolution_proceeds` | none | Pays one active member their pro-rata share and closes their member record |
| `cancel_dissolution` | none | Proposer cancels before execution and closes the proposal account |

### Buyout flow

```mermaid
sequenceDiagram
    participant Seller
    participant CoOwner
    participant Program
    participant Token

    Seller->>Program: request_buyout(reserve, commit window, reveal window)
    Program-->>Seller: seller share locked

    CoOwner->>Program: commit_bid(commitment hash, escrow)
    Program->>Token: transfer escrow to the bid vault

    Note over CoOwner,Program: commit window closes

    CoOwner->>Program: reveal_bid(amount, salt)
    Program-->>Program: verify hash and record the highest bid

    Note over Program: reveal window closes

    Program->>Token: pay the seller minus the fee
    Program->>Token: pay the treasury fee
    Program-->>CoOwner: transfer the seller share to the winner
```

The commitment is:

```text
sha256("tandem-bid-v1" || amount_u64_le || salt[32] || bidder || buyout)
```

The bidder commits the hash and escrows the full bid. The amount stays hidden until the commit deadline. After the deadline, the bidder reveals the amount and salt. The program checks the hash, the reserve, and the escrow, then records the highest revealed bid.

### Buyout state machine

```mermaid
stateDiagram-v2
    [*] --> Committing
    Committing --> Revealing: first reveal
    Committing --> Cancelled: seller cancels with no bids
    Revealing --> Settled: settle with a valid highest bid
    Revealing --> Cancelled: expire with no valid bid
    Settled --> [*]
    Cancelled --> [*]
```

### Dissolution

Not every tandem ends with one owner buying out another. The group may sell the asset, move it to a family member, or simply stop. Dissolution is the whole-asset exit.

- Any active owner can propose dissolution and name the wallet that should receive the title NFT.
- Approval is weighted by shares. More than 50 percent is required to execute.
- Execution transfers the supply-1 title to the recipient and snapshots the maintenance vault.
- Every active owner can then claim their pro-rata share of the snapshot. The final claim sweeps rounding dust.
- The proposer can cancel before execution. Canceling closes the proposal account and returns its rent.
- After execution, deposits, new expenses, buyouts, and new exit markets are closed.

```mermaid
sequenceDiagram
    participant Member
    participant Program
    participant Token

    Member->>Program: propose_dissolution(title_recipient)
    Program-->>Program: proposer approval recorded

    Member->>Program: approve_dissolution()
    Program-->>Program: approval weight > 50 percent

    Member->>Program: execute_dissolution()
    Program->>Token: transfer title NFT to recipient
    Program-->>Program: snapshot maintenance vault

    Member->>Program: claim_dissolution_proceeds()
    Program->>Token: transfer pro-rata USDC
```

The title recipient does not receive the maintenance vault. Vault claims stay with the cap table, so the member who happens to hold the title cannot take the group's maintenance funds.

![Dissolution](docs/screenshots/dissolution.png)

![Asset page](docs/screenshots/asset.png)

## Repository layout

```text
.
  Anchor.toml
  Cargo.toml
  programs/tandem/          Anchor program
    src/lib.rs              Instructions, contexts, CPIs
    src/state.rs            Accounts, enums, events
    src/errors.rs           Error codes
  tests/                    Local lifecycle and seed scripts
    e2e.ts
    seed.ts
  app/                      Next.js frontend
    app/                    Routes
    components/
    lib/solana/             Kit client, IDL coders, PDAs, instructions
    public/
  docs/
    RESEARCH.md
    ARCHITECTURE.md
    SECURITY.md
    DEMO.md
    ADR.md
    screenshots/
  README.md
```

## Quick start on a local validator

### Prerequisites

- Rust 1.89 or newer. The build was tested with Rust 1.99.1.
- Solana CLI 4.1.2.
- Anchor CLI 1.2.2.
- Node.js 20.18 or newer. The build was tested with Node.js 26.13.0.
- npm.

Install Solana:

```bash
sh -c "$(curl -sSfL https://release.anza.xyz/stable/install)"
export PATH="$HOME/.local/share/solana/install/active_release/bin:$PATH"
solana --version
```

Install Anchor 1.2.2 from the OtterSec release for Linux x86_64:

```bash
mkdir -p ~/.local/bin
curl -L https://github.com/otter-sec/anchor/releases/download/v1.2.2/anchor-1.2.2-x86_64-unknown-linux-gnu \
  -o ~/.local/bin/anchor
chmod +x ~/.local/bin/anchor
export PATH="$HOME/.local/bin:$PATH"
anchor --version
```

`anchor build` downloads Solana platform tools on first use. The build was verified with platform tools v1.57.

### Build the program

```bash
anchor build
ls -lh target/deploy/tandem.so
```

### Start a validator and deploy

```bash
solana-test-validator --reset --ledger .test-ledger
```

In a second terminal:

```bash
solana config set --url http://127.0.0.1:8899
solana airdrop 100
solana program deploy target/deploy/tandem.so \
  --program-id target/deploy/tandem-keypair.json
```

The program keypair is gitignored. The program ID in `programs/tandem/src/lib.rs`, `Anchor.toml`, and the frontend environment must match the public key of that keypair.

### Seed the demo

```bash
cd tests
npm install
RPC_URL=http://127.0.0.1:8899 CLUSTER=localnet npx tsx seed.ts
```

This creates:

- a devUSDC mint
- the program config with a 1 percent fee
- three demo identities named Alex, Sam, and Riley in `app/public/demo-keys.json`
- a 1976 Airstream asset with a 40, 30, 30 cap table
- a 240 devUSDC maintenance vault and a paid 40 devUSDC repair expense
- `app/.env.local` with the program, mint, and asset addresses

The demo keys are for devnet and localnet only. Do not use them for real funds.

### Run the app

```bash
cd app
npm install
npm run dev
```

Open `http://localhost:3000/app`, click Connect, then choose Use devnet demo identities. Switch between Alex, Sam, and Riley in the top right role selector.

## Other screens

The registration flow starts with the asset record and a live draft preview.
No funds move until the registration is confirmed.

![Register an asset](docs/screenshots/create.png)

The activity page combines a registry record derived from current accounts with
the transaction signatures returned by the RPC. Instruction names are read from
the program logs.

![Registry activity](docs/screenshots/activity.png)

## Testing

### Program lifecycle

`tests/e2e.ts` runs the full lifecycle on a local validator:

```bash
cd tests
RPC_URL=http://127.0.0.1:8899 npx tsx e2e.ts
```

It checks:

- config initialization and devUSDC minting
- asset creation with a supply-1 title NFT
- 40, 30, 30 share purchases
- activation
- maintenance deposits
- weighted expense approval and payout
- buyout request with a locked seller share
- two sealed bids with escrow
- seller self-bid rejection
- commit deadline, reveal, and double reveal rejection
- settlement, 1 percent fee, share transfer, and authority handover
- losing bid refund and winner remainder refund
- double settle rejection
- dissolution proposed by a minority owner
- execution rejected below the approval threshold
- approval by the majority, title transfer, and vault snapshot
- pro-rata claims by every active member and a zero vault remainder
- double claim rejection and deposit rejection after dissolution
- unit tests for basis-point math, string bounds, and commitment binding

The local run completed successfully on 2026-11-28. Run the test before any deployment.

### Client encoding

`app/scripts/encode-check.ts` compares the browser instruction encoding against Anchor's generated client for every instruction with arguments. It passed for `create_asset`, `join_asset`, `request_buyout`, `commit_bid`, `reveal_bid`, `deposit_funds`, `propose_expense`, `approve_expense`, and `refund_bid`.

```bash
cd app
NEXT_PUBLIC_PAYMENT_MINT=<mint> npx tsx scripts/encode-check.ts
```

### UI

The frontend was driven end to end with Playwright on a local validator. The run connected demo identities, opened the asset, requested an exit, submitted two sealed bids, revealed both, settled the buyout, and verified the new cap table. There were zero console errors. Every step signed a real local transaction.

## Devnet deployment

The program is live on Solana devnet.

| Item | Address |
|---|---|
| Program | `HyASuMve8qLDqzgB42qAafskMX14NBWZRMf1atTEmtpe` |
| ProgramData | `DmEETQkUqsCna17dwVr5ygHaRwbMyZMQVUF7vPM6FNaZ` |
| Deploy wallet | `a7WqAoWYhSses1JTErTm7Xt5kq9ZYsgxLC7MEzKXc8n` |
| Demo asset | `ExfokZFHJAgLxE3fUH5eEJu7dJtVw39KoN2JAmJhy2bQ` |
| Title mint | `8Pb2ymJw3DaYFsYJpnp678QAc2fWDeFo3H2juUnGSN3i` |
| Payment mint | `ENmwu3FNsUjtxMmCPC4UQjYFQkQTZgSKQSu7E6ogUULH` |
| USDC vault | `6yjZUPiYCcTyRaGYD5aRA8yL3GsKxJSSmcsa7kXXM8CM` |

- Program: https://explorer.solana.com/address/HyASuMve8qLDqzgB42qAafskMX14NBWZRMf1atTEmtpe?cluster=devnet
- Deploy transaction: https://explorer.solana.com/tx/4kseGWhA9vNidGKXb5VA5CkpTKkVagmqvpFdHX8oUxJUGpbQeubELWxFi9KwX7xhKiDivK6HszQ9Pdp3FjUTF65x?cluster=devnet
- Demo asset: https://explorer.solana.com/address/ExfokZFHJAgLxE3fUH5eEJu7dJtVw39KoN2JAmJhy2bQ?cluster=devnet

The deploy signature, asset address, mint addresses, and seed transactions are real devnet records. The simulation was not used for these values.

### Reproduce the deployment

```bash
solana config set --url devnet
solana program deploy target/deploy/tandem.so \
  --program-id target/deploy/tandem-keypair.json
```

Then seed devnet:

```bash
cd tests
RPC_URL=https://api.devnet.solana.com CLUSTER=devnet npx tsx seed.ts
```

The seed reuses an existing config and mint when they already exist. It writes `app/.env.local` and `app/public/demo-keys.json` for the devnet addresses.

The public devnet RPC faucet is closed. Fund the deploy wallet through an allowlisted devnet faucet such as `https://www.devnetfaucet.org/` or the Solana Foundation faucet. Never share the deploy wallet secret key.

### Frontend deployment

```bash
cd app
npm run build
```

The app is deployed on Vercel at https://tandem-coral-three.vercel.app. Set the `NEXT_PUBLIC_*` variables from `app/.env.local` in the project environment settings. The app talks directly to the RPC, so no backend is required.

`app/.vercelignore` excludes `public/demo-keys.json`. The public app is wallet-only. The demo identities are generated by the seed script and are not deployed.

## Security

See `docs/SECURITY.md` for the full trust boundary and attack surface review. The main invariants are:

- The sum of member shares is 10,000 basis points for every asset.
- The title mint supply is one and its token account is owned by the Asset PDA.
- Only the Asset PDA can move the title token or the USDC vault.
- A seller cannot bid on their own buyout.
- A revealed bid is at least the reserve and at most the escrow.
- The highest revealed bid wins, and a bid can be refunded at most once.
- Deadlines use `Clock::unix_timestamp`, so settlement cannot happen early.
- All token accounts are checked for mint, owner, and token program.
- Arithmetic uses checked operations with u128 intermediate values.

No security audit has been performed. This is a devnet prototype.

## Known limitations

- Physical title transfer is off chain. The title NFT is the program's digital deed and a real deployment needs a legal wrapper.
- The program is upgradeable by the devnet deploy wallet. A production deployment should move the upgrade authority to a multisig and publish reproducible builds.
- Only existing co-owners can bid. External bidders, partial exits, and a secondary share market are future work.
- Dissolution requires a majority of shares to cooperate. A group that cannot reach the threshold stays in its current state.
- Unclaimed dissolution balances remain in the vault until the owner claims them. There is no admin sweep.
- Expense approval weight is captured when each member approves. A production version should recompute weight at payment time or clear approvals for members who exit.
- The demo identities are custodial devnet keys for recording. They are not a production wallet experience.
- The UI depends on the configured RPC. Use a dedicated devnet RPC for a live demo.
- The 1 percent fee and treasury are fixed at initialization. On-chain governance is future work.

![Exit market](docs/screenshots/exit-market.png)

## Demo video

See `docs/DEMO.md` for the three-minute script, recording sequence, required transactions, and fallback plan.

## AI attribution

This project was built with DeepSeek V4.1 Flash running in OpenCode. AI assisted with research, protocol design, Rust and Anchor implementation, TypeScript client code, tests, UI implementation, and documentation. The project owner directed the product and is responsible for the submission and demo. The official Solana Foundation `solana-dev` skill informed the workflow.

No transaction signatures, deployment addresses, or test results in this repository are invented. The local test results are from the local validator. The devnet deployment, seed addresses, and deploy signature are from a real devnet run. The screenshots are from the devnet deployment.

## License

MIT. See `LICENSE`.

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { createHash } from "node:crypto";
import * as anchor from "@anchor-lang/core";
import {
  Connection,
  Keypair,
  PublicKey,
  SystemProgram,
  sendAndConfirmTransaction,
  Transaction,
} from "@solana/web3.js";
import {
  TOKEN_PROGRAM_ID,
  createMint,
  createAssociatedTokenAccountIdempotent,
  mintTo,
} from "@solana/spl-token";

const RPC = process.env.RPC_URL ?? "http://127.0.0.1:8899";
const CLUSTER = process.env.CLUSTER ?? "localnet";
const WALLET_PATH =
  process.env.ANCHOR_WALLET ?? `${process.env.HOME}/.config/solana/id.json`;
const APP_DIR = new URL("../app/", import.meta.url);
const idl = JSON.parse(
  readFileSync(new URL("../target/idl/tandem.json", import.meta.url), "utf8"),
);
const PROGRAM_ID = new PublicKey(idl.address);

const admin = Keypair.fromSecretKey(
  Uint8Array.from(JSON.parse(readFileSync(WALLET_PATH, "utf8"))),
);
const connection = new Connection(RPC, "confirmed");
const provider = new anchor.AnchorProvider(
  connection,
  new anchor.Wallet(admin),
  { commitment: "confirmed" },
);
anchor.setProvider(provider);
const program = new anchor.Program(idl as anchor.Idl, provider);

const BN = anchor.BN;
const U32 = (n: number) => {
  const b = Buffer.alloc(4);
  b.writeUInt32LE(n, 0);
  return b;
};

function pda(seeds: Buffer[], label: string): PublicKey {
  const [address, bump] = PublicKey.findProgramAddressSync(seeds, PROGRAM_ID);
  console.log(`  ${label}: ${address.toBase58()} (bump ${bump})`);
  return address;
}

async function fundSol(destination: PublicKey, lamports: number) {
  const transaction = new Transaction().add(
    SystemProgram.transfer({
      fromPubkey: admin.publicKey,
      toPubkey: destination,
      lamports,
    }),
  );
  const signature = await sendAndConfirmTransaction(connection, transaction, [
    admin,
  ]);
  console.log(`  funded ${destination.toBase58().slice(0, 8)}…: ${signature}`);
}

function saveDemoKeys(identities: Array<{
  role: string;
  name: string;
  keypair: Keypair;
}>) {
  const publicDir = new URL("public/", APP_DIR);
  mkdirSync(publicDir, { recursive: true });
  const payload = {
    network: CLUSTER,
    programId: PROGRAM_ID.toBase58(),
    identities: identities.map(({ role, name, keypair }) => ({
      role,
      name,
      address: keypair.publicKey.toBase58(),
      secretKey: Array.from(keypair.secretKey),
    })),
  };
  writeFileSync(
    new URL("demo-keys.json", publicDir),
    JSON.stringify(payload, null, 2) + "\n",
  );
  console.log("  wrote app/public/demo-keys.json");
}

function saveEnv(values: Record<string, string>) {
  const lines = Object.entries(values).map(
    ([key, value]) => `${key}=${value}`,
  );
  writeFileSync(new URL(".env.local", APP_DIR), lines.join("\n") + "\n");
  console.log("  wrote app/.env.local");
}

async function main() {
  console.log("Tandem seed");
  console.log("Program:", PROGRAM_ID.toBase58());
  console.log("Admin:", admin.publicKey.toBase58());
  console.log("RPC:", RPC);

  console.log("\n0. Demo identities");
  const alex = Keypair.generate();
  const sam = Keypair.generate();
  const riley = Keypair.generate();
  const vendor = Keypair.generate();
  const demo = [
    { role: "alex", name: "Alex", keypair: alex },
    { role: "sam", name: "Sam", keypair: sam },
    { role: "riley", name: "Riley", keypair: riley },
  ];
  for (const identity of demo) {
    console.log(`  ${identity.name}: ${identity.keypair.publicKey.toBase58()}`);
    await fundSol(identity.keypair.publicKey, 100_000_000);
  }
  await fundSol(vendor.publicKey, 50_000_000);
  saveDemoKeys(demo);

  console.log("\n1. Config and payment mint");
  const config = pda([Buffer.from("config")], "config");
  const existingConfig = await program.account.config.fetchNullable(config);
  let mint: PublicKey;
  let treasury: PublicKey;

  if (existingConfig) {
    mint = existingConfig.treasuryMint;
    treasury = existingConfig.treasury;
    console.log("  using existing config mint:", mint.toBase58());
  } else {
    mint = await createMint(connection, admin, admin.publicKey, null, 6);
    console.log("  devUSDC mint:", mint.toBase58());
    treasury = await createAssociatedTokenAccountIdempotent(
      connection,
      admin,
      mint,
      admin.publicKey,
    );
    await program.methods
      .initializeConfig(100)
      .accounts({
        admin: admin.publicKey,
        config,
        treasuryMint: mint,
        treasury,
        systemProgram: SystemProgram.programId,
      })
      .rpc();
    console.log("  config initialized with 1% fee");
  }

  const atas: Record<string, PublicKey> = {};
  for (const identity of [...demo, { role: "admin", name: "Admin", keypair: admin }]) {
    atas[identity.role] = await createAssociatedTokenAccountIdempotent(
      connection,
      admin,
      mint,
      identity.keypair.publicKey,
    );
  }
  const vendorAta = await createAssociatedTokenAccountIdempotent(
    connection,
    admin,
    mint,
    vendor.publicKey,
  );

  for (const identity of demo) {
    await mintTo(
      connection,
      admin,
      mint,
      atas[identity.role],
      admin,
      5_000_000_000,
    );
    console.log(`  minted 5,000 devUSDC to ${identity.name}`);
  }

  console.log("\n2. Creating the demo asset");
  const assetNonce = new BN(Date.now());
  const asset = pda(
    [
      Buffer.from("asset"),
      alex.publicKey.toBuffer(),
      assetNonce.toArrayLike(Buffer, "le", 8),
    ],
    "asset",
  );
  const titleMint = pda(
    [Buffer.from("title_mint"), asset.toBuffer()],
    "title mint",
  );
  const usdcVault = pda(
    [Buffer.from("usdc_vault"), asset.toBuffer()],
    "usdc vault",
  );
  const titleVault = pda(
    [Buffer.from("title_vault"), asset.toBuffer()],
    "title vault",
  );
  const alexMember = pda(
    [Buffer.from("member"), asset.toBuffer(), alex.publicKey.toBuffer()],
    "alex member",
  );
  const samMember = pda(
    [Buffer.from("member"), asset.toBuffer(), sam.publicKey.toBuffer()],
    "sam member",
  );
  const rileyMember = pda(
    [Buffer.from("member"), asset.toBuffer(), riley.publicKey.toBuffer()],
    "riley member",
  );
  const documentHash = createHash("sha256")
    .update("1976 Airstream Trade Wind title reference + Tandem operating agreement v1")
    .digest();

  await program.methods
    .createAsset(
      assetNonce,
      "1976 Airstream Trade Wind",
      "camper",
      "A shared silver trailer for slow weekends. Three owners, one clear exit rule.",
      "/photo-1523987355523-c7b5b0dd90a7.jpg",
      [...documentHash],
      new BN(3_000_000_000),
      10_000,
    )
    .accounts({
      creator: alex.publicKey,
      config,
      asset,
      titleMint,
      paymentMint: mint,
      usdcVault,
      titleVault,
      creatorMember: alexMember,
      tokenProgram: TOKEN_PROGRAM_ID,
      systemProgram: SystemProgram.programId,
    })
    .signers([alex])
    .rpc();
  console.log("  asset created");

  await program.methods
    .joinAsset(3_000)
    .accounts({
      buyer: sam.publicKey,
      config,
      asset,
      creatorMember: alexMember,
      buyerMember: samMember,
      buyerUsdc: atas.sam,
      creatorUsdc: atas.alex,
      tokenProgram: TOKEN_PROGRAM_ID,
      systemProgram: SystemProgram.programId,
    })
    .signers([sam])
    .rpc();
  await program.methods
    .joinAsset(3_000)
    .accounts({
      buyer: riley.publicKey,
      config,
      asset,
      creatorMember: alexMember,
      buyerMember: rileyMember,
      buyerUsdc: atas.riley,
      creatorUsdc: atas.alex,
      tokenProgram: TOKEN_PROGRAM_ID,
      systemProgram: SystemProgram.programId,
    })
    .signers([riley])
    .rpc();
  await program.methods
    .activateAsset()
    .accounts({
      authority: alex.publicKey,
      config,
      asset,
      creatorMember: alexMember,
    })
    .signers([alex])
    .rpc();
  console.log("  shares sold 30/30 and asset activated");

  for (const [identity, member, amount] of [
    [alex, alexMember, 40_000_000],
    [sam, samMember, 100_000_000],
    [riley, rileyMember, 100_000_000],
  ] as const) {
    await program.methods
      .depositFunds(new BN(amount))
      .accounts({
        owner: identity.publicKey,
        asset,
        member,
        ownerUsdc: atas[identity === alex ? "alex" : identity === sam ? "sam" : "riley"],
        usdcVault,
        tokenProgram: TOKEN_PROGRAM_ID,
      })
      .signers([identity])
      .rpc();
  }
  console.log("  maintenance vault funded with 240 devUSDC");

  const expenseIndex = (await program.account.asset.fetch(asset)).expenseIndex;
  const expense = pda(
    [Buffer.from("expense"), asset.toBuffer(), U32(expenseIndex)],
    "expense",
  );
  const receiptHash = createHash("sha256")
    .update("invoice: brake service, 40 devUSDC")
    .digest();
  await program.methods
    .proposeExpense(
      new BN(40_000_000),
      vendor.publicKey,
      "repair",
      [...receiptHash],
    )
    .accounts({
      proposer: alex.publicKey,
      asset,
      proposerMember: alexMember,
      expense,
      usdcVault,
      systemProgram: SystemProgram.programId,
    })
    .signers([alex])
    .rpc();
  for (const [identity, member] of [
    [alex, alexMember],
    [sam, samMember],
  ] as const) {
    await program.methods
      .approveExpense()
      .accounts({
        approver: identity.publicKey,
        asset,
        approverMember: member,
        expense,
        payeeUsdc: vendorAta,
        usdcVault,
        tokenProgram: TOKEN_PROGRAM_ID,
      })
      .signers([identity])
      .rpc();
  }
  console.log("  repair expense approved by 70% and paid");

  const finalAsset = await program.account.asset.fetch(asset);
  const finalAlex = await program.account.member.fetch(alexMember);
  const finalSam = await program.account.member.fetch(samMember);
  const finalRiley = await program.account.member.fetch(rileyMember);

  saveEnv({
    NEXT_PUBLIC_SOLANA_RPC_URL: RPC,
    NEXT_PUBLIC_CLUSTER: CLUSTER,
    NEXT_PUBLIC_PROGRAM_ID: PROGRAM_ID.toBase58(),
    NEXT_PUBLIC_PAYMENT_MINT: mint.toBase58(),
    NEXT_PUBLIC_DEMO_ASSET: asset.toBase58(),
  });

  console.log("\nSeed complete");
  console.log("Asset:", asset.toBase58());
  console.log("Title mint:", titleMint.toBase58());
  console.log(
    "Shares:",
    finalAlex.shareBps,
    finalSam.shareBps,
    finalRiley.shareBps,
  );
  console.log("Asset status:", Object.keys(finalAsset.status)[0]);
  console.log("\nRun the app:");
  console.log("  cd app && npm run dev");
  console.log("Then open http://localhost:3000/app");
}

main().catch((error) => {
  console.error("\nSEED FAILED");
  console.error(error);
  process.exit(1);
});

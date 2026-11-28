import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import * as anchor from "@anchor-lang/core";
import {
  Connection,
  Keypair,
  PublicKey,
  SystemProgram,
  Transaction,
  sendAndConfirmTransaction,
} from "@solana/web3.js";
import {
  TOKEN_PROGRAM_ID,
  createMint,
  createAssociatedTokenAccount,
  getAssociatedTokenAddressSync,
  mintTo,
  getAccount,
} from "@solana/spl-token";

const RPC = process.env.RPC_URL ?? "http://127.0.0.1:8899";
const WALLET_PATH =
  process.env.ANCHOR_WALLET ?? `${process.env.HOME}/.config/solana/id.json`;

const idl = JSON.parse(
  readFileSync(new URL("../target/idl/tandem.json", import.meta.url), "utf8"),
);
const PROGRAM_ID = new PublicKey(idl.address);

const connection = new Connection(RPC, "confirmed");
const admin = Keypair.fromSecretKey(
  Uint8Array.from(JSON.parse(readFileSync(WALLET_PATH, "utf8"))),
);
const wallet = new anchor.Wallet(admin);
const provider = new anchor.AnchorProvider(connection, wallet, {
  commitment: "confirmed",
});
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

function commitment(
  amount: anchor.BN,
  salt: Buffer,
  bidder: PublicKey,
  buyout: PublicKey,
): Buffer {
  const amountBuf = Buffer.alloc(8);
  amountBuf.writeBigUInt64LE(BigInt(amount.toString()));
  return createHash("sha256")
    .update(Buffer.from("tandem-bid-v1"))
    .update(amountBuf)
    .update(salt)
    .update(bidder.toBuffer())
    .update(buyout.toBuffer())
    .digest();
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function expectFail(promise: Promise<unknown>, label: string) {
  try {
    await promise;
    throw new Error(`Expected failure but succeeded: ${label}`);
  } catch (error) {
    if (String(error).includes("Expected failure but succeeded")) throw error;
    console.log(`  ✓ rejected as expected: ${label}`);
  }
}

async function main() {
  console.log("Tandem localnet lifecycle");
  console.log("Program:", PROGRAM_ID.toBase58());
  console.log("Admin:", admin.publicKey.toBase58());

  const creator = admin;
  const buyer1 = Keypair.generate();
  const buyer2 = Keypair.generate();
  const vendor = Keypair.generate();
  const treasuryOwner = Keypair.generate();

  console.log("\n0. Funding test wallets");
  for (const [label, kp] of [
    ["buyer1", buyer1],
    ["buyer2", buyer2],
    ["vendor", vendor],
  ] as const) {
    const sig = await connection.requestAirdrop(kp.publicKey, 2_000_000_000);
    await connection.confirmTransaction(sig, "confirmed");
    console.log(`  ${label}: ${kp.publicKey.toBase58()}`);
  }

  console.log("\n1. Creating devUSDC mint");
  const mint = await createMint(
    connection,
    admin,
    admin.publicKey,
    null,
    6,
  );
  console.log("  mint:", mint.toBase58());

  const creatorAta = await createAssociatedTokenAccount(
    connection,
    admin,
    mint,
    creator.publicKey,
  );
  const buyer1Ata = await createAssociatedTokenAccount(
    connection,
    admin,
    mint,
    buyer1.publicKey,
  );
  const buyer2Ata = await createAssociatedTokenAccount(
    connection,
    admin,
    mint,
    buyer2.publicKey,
  );
  const vendorAta = await createAssociatedTokenAccount(
    connection,
    admin,
    mint,
    vendor.publicKey,
  );
  const treasuryAta = await createAssociatedTokenAccount(
    connection,
    admin,
    mint,
    treasuryOwner.publicKey,
  );

  await mintTo(connection, admin, mint, buyer1Ata, admin, 5_000_000_000);
  await mintTo(connection, admin, mint, buyer2Ata, admin, 5_000_000_000);
  await mintTo(connection, admin, mint, creatorAta, admin, 1_000_000_000);
  console.log("  funded buyers with 5,000 devUSDC each");

  console.log("\n2. Initializing config");
  const config = pda([Buffer.from("config")], "config");
  await program.methods
    .initializeConfig(100)
    .accounts({
      admin: admin.publicKey,
      config,
      treasuryMint: mint,
      treasury: treasuryAta,
      systemProgram: SystemProgram.programId,
    })
    .rpc();
  const configAccount = await program.account.config.fetch(config);
  console.log(
    "  fee bps:",
    configAccount.feeBps,
    "treasury:",
    configAccount.treasury.toBase58(),
  );

  console.log("\n3. Creating asset");
  const assetNonce = new BN(Date.now());
  const asset = pda(
    [
      Buffer.from("asset"),
      creator.publicKey.toBuffer(),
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
  const creatorMember = pda(
    [Buffer.from("member"), asset.toBuffer(), creator.publicKey.toBuffer()],
    "creator member",
  );
  const documentHash = createHash("sha256")
    .update("1976 Airstream Trade Wind title + operating agreement")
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
      creator: creator.publicKey,
      config,
      asset,
      titleMint,
      paymentMint: mint,
      usdcVault,
      titleVault,
      creatorMember,
      tokenProgram: TOKEN_PROGRAM_ID,
      systemProgram: SystemProgram.programId,
    })
    .rpc();

  let assetAccount = await program.account.asset.fetch(asset);
  let creatorMemberAccount = await program.account.member.fetch(creatorMember);
  console.log(
    "  status:",
    Object.keys(assetAccount.status)[0],
    "value:",
    assetAccount.assetValue.toString(),
    "creator share:",
    creatorMemberAccount.shareBps,
  );

  console.log("\n4. Buying shares");
  const buyer1Member = pda(
    [Buffer.from("member"), asset.toBuffer(), buyer1.publicKey.toBuffer()],
    "buyer1 member",
  );
  const buyer2Member = pda(
    [Buffer.from("member"), asset.toBuffer(), buyer2.publicKey.toBuffer()],
    "buyer2 member",
  );
  await program.methods
    .joinAsset(3_000)
    .accounts({
      buyer: buyer1.publicKey,
      config,
      asset,
      creatorMember,
      buyerMember: buyer1Member,
      buyerUsdc: buyer1Ata,
      creatorUsdc: creatorAta,
      tokenProgram: TOKEN_PROGRAM_ID,
      systemProgram: SystemProgram.programId,
    })
    .signers([buyer1])
    .rpc();
  await program.methods
    .joinAsset(3_000)
    .accounts({
      buyer: buyer2.publicKey,
      config,
      asset,
      creatorMember,
      buyerMember: buyer2Member,
      buyerUsdc: buyer2Ata,
      creatorUsdc: creatorAta,
      tokenProgram: TOKEN_PROGRAM_ID,
      systemProgram: SystemProgram.programId,
    })
    .signers([buyer2])
    .rpc();

  creatorMemberAccount = await program.account.member.fetch(creatorMember);
  const buyer1MemberAccount = await program.account.member.fetch(buyer1Member);
  const buyer2MemberAccount = await program.account.member.fetch(buyer2Member);
  console.log(
    "  shares:",
    creatorMemberAccount.shareBps,
    buyer1MemberAccount.shareBps,
    buyer2MemberAccount.shareBps,
  );
  console.log(
    "  buyer1 paid:",
    buyer1MemberAccount.contributed.toString(),
    "buyer2 paid:",
    buyer2MemberAccount.contributed.toString(),
  );

  console.log("\n5. Activating asset");
  await program.methods
    .activateAsset()
    .accounts({
      authority: creator.publicKey,
      config,
      asset,
      creatorMember,
    })
    .rpc();
  assetAccount = await program.account.asset.fetch(asset);
  console.log("  status:", Object.keys(assetAccount.status)[0]);

  console.log("\n6. Funding maintenance vault");
  await program.methods
    .depositFunds(new BN(40_000_000))
    .accounts({
      owner: creator.publicKey,
      asset,
      member: creatorMember,
      ownerUsdc: creatorAta,
      usdcVault,
      tokenProgram: TOKEN_PROGRAM_ID,
    })
    .rpc();
  await program.methods
    .depositFunds(new BN(100_000_000))
    .accounts({
      owner: buyer1.publicKey,
      asset,
      member: buyer1Member,
      ownerUsdc: buyer1Ata,
      usdcVault,
      tokenProgram: TOKEN_PROGRAM_ID,
    })
    .signers([buyer1])
    .rpc();
  await program.methods
    .depositFunds(new BN(100_000_000))
    .accounts({
      owner: buyer2.publicKey,
      asset,
      member: buyer2Member,
      ownerUsdc: buyer2Ata,
      usdcVault,
      tokenProgram: TOKEN_PROGRAM_ID,
    })
    .signers([buyer2])
    .rpc();
  console.log("  vault:", (await getAccount(connection, usdcVault)).amount.toString());

  console.log("\n7. Proposing and approving an expense");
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
      proposer: creator.publicKey,
      asset,
      proposerMember: creatorMember,
      expense,
      usdcVault,
      systemProgram: SystemProgram.programId,
    })
    .rpc();
  await program.methods
    .approveExpense()
    .accounts({
      approver: creator.publicKey,
      asset,
      approverMember: creatorMember,
      expense,
      payeeUsdc: vendorAta,
      usdcVault,
      tokenProgram: TOKEN_PROGRAM_ID,
    })
    .rpc();
  await program.methods
    .approveExpense()
    .accounts({
      approver: buyer1.publicKey,
      asset,
      approverMember: buyer1Member,
      expense,
      payeeUsdc: vendorAta,
      usdcVault,
      tokenProgram: TOKEN_PROGRAM_ID,
    })
    .signers([buyer1])
    .rpc();
  const expenseAccount = await program.account.expense.fetch(expense);
  console.log(
    "  status:",
    Object.keys(expenseAccount.status)[0],
    "approval weight:",
    expenseAccount.approvalWeightBps,
  );
  console.log(
    "  vendor received:",
    (await getAccount(connection, vendorAta)).amount.toString(),
  );

  console.log("\n8. Requesting buyout");
  const buyoutIndex = (await program.account.asset.fetch(asset)).buyoutIndex;
  const buyout = pda(
    [Buffer.from("buyout"), asset.toBuffer(), U32(buyoutIndex)],
    "buyout",
  );
  await program.methods
    .requestBuyout(new BN(1_000_000_000), new BN(30), new BN(30))
    .accounts({
      seller: buyer1.publicKey,
      config,
      asset,
      sellerMember: buyer1Member,
      buyout,
      systemProgram: SystemProgram.programId,
    })
    .signers([buyer1])
    .rpc();
  const buyoutAccount = await program.account.buyout.fetch(buyout);
  console.log(
    "  reserve:",
    buyoutAccount.reservePrice.toString(),
    "commit deadline:",
    buyoutAccount.commitDeadline.toString(),
    "reveal deadline:",
    buyoutAccount.revealDeadline.toString(),
  );
  console.log(
    "  seller status:",
    Object.keys((await program.account.member.fetch(buyer1Member)).status)[0],
  );

  console.log("\n9. Sealed bids");
  const buyer2Bid = pda(
    [Buffer.from("bid"), buyout.toBuffer(), buyer2.publicKey.toBuffer()],
    "buyer2 bid",
  );
  const buyer2BidVault = pda(
    [Buffer.from("bid_vault"), buyer2Bid.toBuffer()],
    "buyer2 bid vault",
  );
  const creatorBid = pda(
    [Buffer.from("bid"), buyout.toBuffer(), creator.publicKey.toBuffer()],
    "creator bid",
  );
  const creatorBidVault = pda(
    [Buffer.from("bid_vault"), creatorBid.toBuffer()],
    "creator bid vault",
  );

  const buyer2Salt = Buffer.from(
    "a1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5c6d7e8f90",
    "hex",
  );
  const creatorSalt = Buffer.from(
    "b1c2d3e4f5061728394a5b6c7d8e9f01b1c2d3e4f5061728394a5b6c7d8e9f01",
    "hex",
  );
  const buyer2Amount = new BN(1_200_000_000);
  const creatorAmount = new BN(1_400_000_000);

  await program.methods
    .commitBid([...commitment(buyer2Amount, buyer2Salt, buyer2.publicKey, buyout)], buyer2Amount)
    .accounts({
      bidder: buyer2.publicKey,
      config,
      asset,
      bidderMember: buyer2Member,
      buyout,
      bid: buyer2Bid,
      paymentMint: mint,
      bidVault: buyer2BidVault,
      bidderUsdc: buyer2Ata,
      tokenProgram: TOKEN_PROGRAM_ID,
      systemProgram: SystemProgram.programId,
    })
    .signers([buyer2])
    .rpc();
  await program.methods
    .commitBid(
      [...commitment(creatorAmount, creatorSalt, creator.publicKey, buyout)],
      new BN(1_500_000_000),
    )
    .accounts({
      bidder: creator.publicKey,
      config,
      asset,
      bidderMember: creatorMember,
      buyout,
      bid: creatorBid,
      paymentMint: mint,
      bidVault: creatorBidVault,
      bidderUsdc: creatorAta,
      tokenProgram: TOKEN_PROGRAM_ID,
      systemProgram: SystemProgram.programId,
    })
    .rpc();
  console.log("  both bids committed (amounts hidden until reveal)");

  await expectFail(
    program.methods
      .commitBid([...commitment(new BN(1), Buffer.alloc(32), buyer1.publicKey, buyout)], new BN(1_000_000_000))
      .accounts({
        bidder: buyer1.publicKey,
        config,
        asset,
        bidderMember: buyer1Member,
        buyout,
        bid: pda([Buffer.from("bid"), buyout.toBuffer(), buyer1.publicKey.toBuffer()], "seller bid"),
        paymentMint: mint,
        bidVault: pda([Buffer.from("bid_vault"), PublicKey.findProgramAddressSync([Buffer.from("bid"), buyout.toBuffer(), buyer1.publicKey.toBuffer()], PROGRAM_ID)[0].toBuffer()], "seller bid vault"),
        bidderUsdc: buyer1Ata,
        tokenProgram: TOKEN_PROGRAM_ID,
        systemProgram: SystemProgram.programId,
      })
      .signers([buyer1])
      .rpc(),
    "seller cannot bid",
  );

  console.log("\n  waiting for commit deadline...");
  await sleep(32_000);

  await program.methods
    .revealBid(buyer2Amount, [...buyer2Salt])
    .accounts({ bidder: buyer2.publicKey, asset, buyout, bid: buyer2Bid })
    .signers([buyer2])
    .rpc();
  await program.methods
    .revealBid(creatorAmount, [...creatorSalt])
    .accounts({ bidder: creator.publicKey, asset, buyout, bid: creatorBid })
    .rpc();
  const revealed = await program.account.buyout.fetch(buyout);
  console.log(
    "  highest:",
    revealed.highestAmount.toString(),
    "bidder:",
    revealed.highestBidder?.toBase58(),
  );

  await expectFail(
    program.methods
      .revealBid(creatorAmount, [...creatorSalt])
      .accounts({ bidder: creator.publicKey, asset, buyout, bid: creatorBid })
      .rpc(),
    "double reveal",
  );

  console.log("\n  waiting for reveal deadline...");
  await sleep(32_000);

  const sellerUsdcBefore = (await getAccount(connection, buyer1Ata)).amount;
  const treasuryBefore = (await getAccount(connection, treasuryAta)).amount;
  await program.methods
    .settleBuyout()
    .accounts({
      settler: admin.publicKey,
      config,
      asset,
      buyout,
      sellerMember: buyer1Member,
      sellerUsdc: buyer1Ata,
      treasury: treasuryAta,
      winner: creator.publicKey,
      winnerMember: creatorMember,
      winningBid: creatorBid,
      winningBidVault: creatorBidVault,
      tokenProgram: TOKEN_PROGRAM_ID,
    })
    .rpc();

  const sellerUsdcAfter = (await getAccount(connection, buyer1Ata)).amount;
  const treasuryAfter = (await getAccount(connection, treasuryAta)).amount;
  const settledMember = await program.account.member.fetch(creatorMember);
  const sellerMember = await program.account.member.fetch(buyer1Member);
  const settledBuyout = await program.account.buyout.fetch(buyout);
  console.log(
    "  seller received:",
    (sellerUsdcAfter - sellerUsdcBefore).toString(),
  );
  console.log("  treasury fee:", (treasuryAfter - treasuryBefore).toString());
  console.log(
    "  winner share:",
    settledMember.shareBps,
    "seller share:",
    sellerMember.shareBps,
    "seller status:",
    Object.keys(sellerMember.status)[0],
  );
  console.log(
    "  buyout status:",
    Object.keys(settledBuyout.status)[0],
    "winning amount:",
    settledBuyout.highestAmount.toString(),
  );

  console.log("\n10. Refunds");
  const buyer2Before = (await getAccount(connection, buyer2Ata)).amount;
  await program.methods
    .refundBid()
    .accounts({
      bidder: buyer2.publicKey,
      asset,
      buyout,
      bid: buyer2Bid,
      bidVault: buyer2BidVault,
      bidderUsdc: buyer2Ata,
      tokenProgram: TOKEN_PROGRAM_ID,
    })
    .signers([buyer2])
    .rpc();
  const buyer2After = (await getAccount(connection, buyer2Ata)).amount;
  console.log("  losing bidder refunded:", (buyer2After - buyer2Before).toString());

  const creatorBefore = (await getAccount(connection, creatorAta)).amount;
  await program.methods
    .refundBid()
    .accounts({
      bidder: creator.publicKey,
      asset,
      buyout,
      bid: creatorBid,
      bidVault: creatorBidVault,
      bidderUsdc: creatorAta,
      tokenProgram: TOKEN_PROGRAM_ID,
    })
    .rpc();
  const creatorAfter = (await getAccount(connection, creatorAta)).amount;
  console.log(
    "  winner remainder refunded:",
    (creatorAfter - creatorBefore).toString(),
  );

  await expectFail(
    program.methods
      .settleBuyout()
      .accounts({
        settler: admin.publicKey,
        config,
        asset,
        buyout,
        sellerMember: buyer1Member,
        sellerUsdc: buyer1Ata,
        treasury: treasuryAta,
        winner: creator.publicKey,
        winnerMember: creatorMember,
        winningBid: creatorBid,
        winningBidVault: creatorBidVault,
        tokenProgram: TOKEN_PROGRAM_ID,
      })
      .rpc(),
    "double settle",
  );

  console.log("\n11. Dissolution");
  const dissolution = pda(
    [Buffer.from("dissolution"), asset.toBuffer()],
    "dissolution",
  );
  const buyer2TitleAta = await createAssociatedTokenAccount(
    connection,
    admin,
    titleMint,
    buyer2.publicKey,
  );
  await program.methods
    .proposeDissolution(buyer2.publicKey)
    .accounts({
      proposer: buyer2.publicKey,
      config,
      asset,
      proposerMember: buyer2Member,
      dissolution,
      systemProgram: SystemProgram.programId,
    })
    .signers([buyer2])
    .rpc();
  let dissolutionAccount = await program.account.dissolution.fetch(dissolution);
  console.log(
    "  proposed by buyer2, approval weight:",
    dissolutionAccount.approvalWeightBps,
  );

  await expectFail(
    program.methods
      .executeDissolution()
      .accounts({
        executor: admin.publicKey,
        config,
        asset,
        dissolution,
        titleVault,
        titleRecipient: buyer2.publicKey,
        recipientTitleAccount: buyer2TitleAta,
        usdcVault,
        tokenProgram: TOKEN_PROGRAM_ID,
      })
      .rpc(),
    "execute before dissolution approval",
  );

  await program.methods
    .approveDissolution()
    .accounts({
      approver: creator.publicKey,
      asset,
      approverMember: creatorMember,
      dissolution,
    })
    .rpc();
  dissolutionAccount = await program.account.dissolution.fetch(dissolution);
  console.log("  approval weight after creator:", dissolutionAccount.approvalWeightBps);

  await expectFail(
    program.methods
      .approveDissolution()
      .accounts({
        approver: buyer2.publicKey,
        asset,
        approverMember: buyer2Member,
        dissolution,
      })
      .signers([buyer2])
      .rpc(),
    "double dissolution approval",
  );

  const vaultBeforeDissolution = (await getAccount(connection, usdcVault)).amount;
  await program.methods
    .executeDissolution()
    .accounts({
      executor: admin.publicKey,
      config,
      asset,
      dissolution,
      titleVault,
      titleRecipient: buyer2.publicKey,
      recipientTitleAccount: buyer2TitleAta,
      usdcVault,
      tokenProgram: TOKEN_PROGRAM_ID,
    })
    .rpc();
  assetAccount = await program.account.asset.fetch(asset);
  dissolutionAccount = await program.account.dissolution.fetch(dissolution);
  console.log(
    "  asset status:",
    Object.keys(assetAccount.status)[0],
    "vault snapshot:",
    dissolutionAccount.vaultSnapshot.toString(),
  );
  console.log(
    "  title recipient balance:",
    (await getAccount(connection, buyer2TitleAta)).amount.toString(),
    "program title vault:",
    (await getAccount(connection, titleVault)).amount.toString(),
  );
  if (
    BigInt(vaultBeforeDissolution.toString()) !==
    BigInt(dissolutionAccount.vaultSnapshot.toString())
  ) {
    throw new Error("vault snapshot does not match the pre-dissolution balance");
  }

  await expectFail(
    program.methods
      .depositFunds(new BN(1_000_000))
      .accounts({
        owner: creator.publicKey,
        asset,
        member: creatorMember,
        ownerUsdc: creatorAta,
        usdcVault,
        tokenProgram: TOKEN_PROGRAM_ID,
      })
      .rpc(),
    "deposit after dissolution",
  );

  const creatorBeforeClaim = (await getAccount(connection, creatorAta)).amount;
  const buyer2BeforeClaim = (await getAccount(connection, buyer2Ata)).amount;
  await program.methods
    .claimDissolutionProceeds()
    .accounts({
      owner: creator.publicKey,
      asset,
      dissolution,
      member: creatorMember,
      usdcVault,
      ownerUsdc: creatorAta,
      tokenProgram: TOKEN_PROGRAM_ID,
    })
    .rpc();
  await program.methods
    .claimDissolutionProceeds()
    .accounts({
      owner: buyer2.publicKey,
      asset,
      dissolution,
      member: buyer2Member,
      usdcVault,
      ownerUsdc: buyer2Ata,
      tokenProgram: TOKEN_PROGRAM_ID,
    })
    .signers([buyer2])
    .rpc();

  const creatorClaimed =
    (await getAccount(connection, creatorAta)).amount - creatorBeforeClaim;
  const buyer2Claimed =
    (await getAccount(connection, buyer2Ata)).amount - buyer2BeforeClaim;
  dissolutionAccount = await program.account.dissolution.fetch(dissolution);
  console.log("  creator claimed:", creatorClaimed.toString());
  console.log("  buyer2 claimed:", buyer2Claimed.toString());
  console.log(
    "  claimed weight:",
    dissolutionAccount.claimedWeightBps,
    "vault remainder:",
    (await getAccount(connection, usdcVault)).amount.toString(),
  );
  if (dissolutionAccount.claimedWeightBps !== 10_000) {
    throw new Error("dissolution claims did not reach the full cap table");
  }

  await expectFail(
    program.methods
      .claimDissolutionProceeds()
      .accounts({
        owner: creator.publicKey,
        asset,
        dissolution,
        member: creatorMember,
        usdcVault,
        ownerUsdc: creatorAta,
        tokenProgram: TOKEN_PROGRAM_ID,
      })
      .rpc(),
    "double dissolution claim",
  );

  console.log("\nTandem lifecycle complete.");
  console.log("Asset:", asset.toBase58());
  console.log("Title mint:", titleMint.toBase58());
  console.log("Buyout:", buyout.toBase58());
}

main().catch((error) => {
  console.error("\nFAILED");
  console.error(error);
  process.exit(1);
});

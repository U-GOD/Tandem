// @ts-nocheck
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import * as anchor from "@anchor-lang/core";
import { Connection, Keypair, PublicKey } from "@solana/web3.js";
import { buildInstruction, bn, findAssetPda, findConfigPda, findTitleMintPda, findUsdcVaultPda, findTitleVaultPda, findMemberPda, findBuyoutPda, findBidPda, findBidVaultPda } from "@/lib/solana/program";
import { buildCreateAsset, buildJoinAsset, buildRequestBuyout, buildCommitBid, buildRevealBid, buildDepositFunds, buildProposeExpense, buildApproveExpense, buildRefundBid } from "@/lib/solana/instructions";

const idl = JSON.parse(readFileSync(new URL("../lib/idl/tandem.json", import.meta.url), "utf8"));
const program = new anchor.Program(idl as anchor.Idl, new anchor.AnchorProvider(new Connection("http://127.0.0.1:8899"), new anchor.Wallet(Keypair.generate()), {}));
const creator = "4dzWSUy1zs14y2NBvA5S94hFhe3p5unqpTMnCJtAVUTg";
const payer = "a7WqAoWYhSses1JTErTm7Xt5kq9ZYsgxLC7MEzKXc8n";
const paymentMint = process.env.NEXT_PUBLIC_PAYMENT_MINT!;
const dummy = (n: number) => new PublicKey(Uint8Array.from({ length: 32 }, (_, i) => (n + i) % 256));

function hex(data: Buffer | Uint8Array) { return Buffer.from(data).toString("hex"); }
function eq(label: string, a: string, b: string) {
  if (a !== b) {
    console.error(`MISMATCH ${label}\n  ours:   ${a}\n  anchor: ${b}`);
    process.exitCode = 1;
  } else {
    console.log(`ok ${label}`);
  }
}
function acct(label: string, pk: PublicKey) { return { publicKey: pk }; }

async function main() {
  const nonce = 123456789n;
  const titleMint = await findTitleMintPda((await findAssetPda(creator as any, nonce)) as any);
  const asset = await findAssetPda(creator as any, nonce);
  const usdcVault = await findUsdcVaultPda(asset);
  const titleVault = await findTitleVaultPda(asset);
  const creatorMember = await findMemberPda(asset, creator as any);
  const config = await findConfigPda();
  const hash = Array.from(createHash("sha256").update("doc").digest());
  const ours = await buildCreateAsset({
    creator: creator as any,
    nonce,
    name: "Test",
    category: "camper",
    description: "A test asset description",
    imageUrl: "/x.jpg",
    documentHash: hash,
    assetValue: 3_000_000_000n,
  });
  const anchorIx = await program.methods
    .createAsset(new anchor.BN(nonce.toString()), "Test", "camper", "A test asset description", "/x.jpg", hash, new anchor.BN(3_000_000_000), 10_000)
    .accounts({
      creator: new PublicKey(creator),
      config: new PublicKey(config),
      asset: new PublicKey(asset),
      titleMint: new PublicKey(titleMint),
      paymentMint: new PublicKey(paymentMint),
      usdcVault: new PublicKey(usdcVault),
      titleVault: new PublicKey(titleVault),
      creatorMember: new PublicKey(creatorMember),
      tokenProgram: new PublicKey("TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"),
      systemProgram: new PublicKey("11111111111111111111111111111111"),
    })
    .instruction();
  eq("create_asset data", hex(ours.instruction.data), hex(anchorIx.data));
  eq("create_asset accounts", JSON.stringify(ours.instruction.accounts.map((a:any)=>a.address)), JSON.stringify(anchorIx.keys.map((k)=>k.pubkey.toBase58())));

  const dummyAsset = {
    creator: creator as any,
    paymentMint: paymentMint as any,
    assetValue: 3_000_000_000n,
    creatorMinShareBps: 1000,
    assetNonce: nonce,
    buyoutIndex: 0,
    expenseIndex: 0,
    titleMint: titleMint as any,
    usdcVault: usdcVault as any,
  } as any;
  const join = await buildJoinAsset({ buyer: payer as any, asset: asset as any, assetAccount: dummyAsset, sharesBps: 3000 });
  const joinIx = await program.methods.joinAsset(3000).accounts({
    buyer: new PublicKey(payer), config: new PublicKey(config), asset: new PublicKey(asset),
    creatorMember: new PublicKey(creatorMember), buyerMember: dummy(1), buyerUsdc: dummy(2), creatorUsdc: dummy(3),
    tokenProgram: new PublicKey("TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"), systemProgram: new PublicKey("11111111111111111111111111111111"),
  }).instruction();
  eq("join_asset data", hex(join[2].data), hex(joinIx.data));

  const buyout = await findBuyoutPda(asset, 0);
  const req = await buildRequestBuyout({ seller: payer as any, asset: asset as any, sellerMember: creatorMember as any, buyoutIndex: 0, reservePrice: 1_000_000_000n, commitSeconds: 60, revealSeconds: 60 });
  const reqIx = await program.methods.requestBuyout(new anchor.BN(1_000_000_000), new anchor.BN(60), new anchor.BN(60)).accounts({
    seller: new PublicKey(payer), config: new PublicKey(config), asset: new PublicKey(asset), sellerMember: new PublicKey(creatorMember), buyout: new PublicKey(buyout), systemProgram: new PublicKey("11111111111111111111111111111111"),
  }).instruction();
  eq("request_buyout data", hex(req.instruction.data), hex(reqIx.data));

  const bid = await findBidPda(buyout, payer as any);
  const bidVault = await findBidVaultPda(bid);
  const salt = new Uint8Array(32).fill(7);
  const commitment = new Uint8Array(32).fill(9);
  const commit = await buildCommitBid({ bidder: payer as any, asset: asset as any, bidderMember: creatorMember as any, buyout: buyout as any, commitment, escrowAmount: 1_200_000_000n });
  const commitIx = await program.methods.commitBid(Array.from(commitment), new anchor.BN(1_200_000_000)).accounts({
    bidder: new PublicKey(payer), config: new PublicKey(config), asset: new PublicKey(asset), bidderMember: new PublicKey(creatorMember), buyout: new PublicKey(buyout),
    bid: new PublicKey(bid), paymentMint: new PublicKey(paymentMint), bidVault: new PublicKey(bidVault), bidderUsdc: dummy(4),
    tokenProgram: new PublicKey("TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"), systemProgram: new PublicKey("11111111111111111111111111111111"),
  }).instruction();
  eq("commit_bid data", hex(commit[1].data), hex(commitIx.data));

  const reveal = await buildRevealBid({ bidder: payer as any, asset: asset as any, buyout: buyout as any, bid: bid as any, amount: 1_200_000_000n, salt });
  const revealIx = await program.methods.revealBid(new anchor.BN(1_200_000_000), Array.from(salt)).accounts({
    bidder: new PublicKey(payer), asset: new PublicKey(asset), buyout: new PublicKey(buyout), bid: new PublicKey(bid),
  }).instruction();
  eq("reveal_bid data", hex(reveal.data), hex(revealIx.data));

  const deposit = await buildDepositFunds({ owner: payer as any, asset: asset as any, member: creatorMember as any, amount: 50_000_000n });
  const depositIx = await program.methods.depositFunds(new anchor.BN(50_000_000)).accounts({
    owner: new PublicKey(payer), asset: new PublicKey(asset), member: new PublicKey(creatorMember), ownerUsdc: dummy(5), usdcVault: new PublicKey(usdcVault), tokenProgram: new PublicKey("TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"),
  }).instruction();
  eq("deposit_funds data", hex(deposit[1].data), hex(depositIx.data));

  const propose = await buildProposeExpense({ proposer: payer as any, asset: asset as any, assetAccount: dummyAsset, proposerMember: creatorMember as any, amount: 25_000_000n, payee: payer as any, category: "repair", receiptHash: hash });
  const proposeIx = await program.methods.proposeExpense(new anchor.BN(25_000_000), new PublicKey(payer), "repair", hash).accounts({
    proposer: new PublicKey(payer), asset: new PublicKey(asset), proposerMember: new PublicKey(creatorMember), expense: dummy(6), usdcVault: new PublicKey(usdcVault), systemProgram: new PublicKey("11111111111111111111111111111111"),
  }).instruction();
  eq("propose_expense data", hex(propose.data), hex(proposeIx.data));

  const approve = await buildApproveExpense({ approver: payer as any, asset: asset as any, approverMember: creatorMember as any, expense: dummy(6) as any, payee: payer as any });
  const approveIx = await program.methods.approveExpense().accounts({
    approver: new PublicKey(payer), asset: new PublicKey(asset), approverMember: new PublicKey(creatorMember), expense: dummy(6), payeeUsdc: dummy(7), usdcVault: new PublicKey(usdcVault), tokenProgram: new PublicKey("TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"),
  }).instruction();
  eq("approve_expense data", hex(approve[1].data), hex(approveIx.data));

  const refund = await buildRefundBid({ bidder: payer as any, asset: asset as any, buyout: buyout as any, bid: bid as any });
  const refundIx = await program.methods.refundBid().accounts({
    bidder: new PublicKey(payer), asset: new PublicKey(asset), buyout: new PublicKey(buyout), bid: new PublicKey(bid), bidVault: new PublicKey(bidVault), bidderUsdc: dummy(8), tokenProgram: new PublicKey("TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"),
  }).instruction();
  eq("refund_bid data", hex(refund[1].data), hex(refundIx.data));
}

main().catch((error) => { console.error(error); process.exit(1); });

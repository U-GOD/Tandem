import {
  findAssociatedTokenPda,
  getCreateAssociatedTokenIdempotentInstruction,
} from "@solana-program/token";
import {
  address,
  createNoopSigner,
  type Address,
  type Instruction,
  type TransactionSigner,
} from "@solana/kit";
import { PAYMENT_MINT } from "@/lib/constants";
import type {
  AssetAccount,
  BidAccount,
  BuyoutAccount,
  ConfigAccount,
  MemberAccount,
} from "./accounts";
import {
  ASSOCIATED_TOKEN_PROGRAM_ADDRESS,
  bn,
  buildInstruction,
  findAssetPda,
  findBidPda,
  findBidVaultPda,
  findBuyoutPda,
  findConfigPda,
  findDissolutionPda,
  findExpensePda,
  findMemberPda,
  findTitleMintPda,
  findTitleVaultPda,
  findUsdcVaultPda,
  pubkeyArg,
  SYSTEM_PROGRAM_ADDRESS,
  TOKEN_PROGRAM_ADDRESS,
} from "./program";

export function paymentMintAddress(): Address {
  if (!PAYMENT_MINT) {
    throw new Error(
      "Payment mint is not configured. Set NEXT_PUBLIC_PAYMENT_MINT.",
    );
  }
  return address(PAYMENT_MINT);
}

export async function findAta(owner: Address): Promise<Address> {
  const [ata] = await findAssociatedTokenPda({
    owner,
    mint: paymentMintAddress(),
    tokenProgram: TOKEN_PROGRAM_ADDRESS,
  });
  return ata;
}

export async function createAtaInstruction(
  payer: Address,
  owner: Address,
  payerSigner?: TransactionSigner | null,
): Promise<Instruction> {
  return createAtaForMintInstruction(payer, owner, paymentMintAddress(), payerSigner);
}

export async function findAtaForMint(
  owner: Address,
  mint: Address,
): Promise<Address> {
  const [ata] = await findAssociatedTokenPda({
    owner,
    mint,
    tokenProgram: TOKEN_PROGRAM_ADDRESS,
  });
  return ata;
}

export async function createAtaForMintInstruction(
  payer: Address,
  owner: Address,
  mint: Address,
  payerSigner?: TransactionSigner | null,
): Promise<Instruction> {
  const [ata] = await findAssociatedTokenPda({
    owner,
    mint,
    tokenProgram: TOKEN_PROGRAM_ADDRESS,
  });
  return getCreateAssociatedTokenIdempotentInstruction({
    payer: payerSigner ?? createNoopSigner(payer),
    ata,
    owner,
    mint,
    systemProgram: SYSTEM_PROGRAM_ADDRESS,
    tokenProgram: TOKEN_PROGRAM_ADDRESS,
  }) as Instruction;
}

export async function buildCreateAsset(params: {
  creator: Address;
  nonce: bigint;
  name: string;
  category: string;
  description: string;
  imageUrl: string;
  documentHash: number[];
  assetValue: bigint;
}): Promise<{
  instruction: Instruction;
  asset: Address;
  titleMint: Address;
}> {
  const config = await findConfigPda();
  const asset = await findAssetPda(params.creator, params.nonce);
  const titleMint = await findTitleMintPda(asset);
  const usdcVault = await findUsdcVaultPda(asset);
  const titleVault = await findTitleVaultPda(asset);
  const creatorMember = await findMemberPda(asset, params.creator);
  const instruction = buildInstruction(
    "create_asset",
    {
      asset_nonce: bn(params.nonce),
      name: params.name,
      category: params.category,
      description: params.description,
      image_url: params.imageUrl,
      document_hash: params.documentHash,
      asset_value: bn(params.assetValue),
      creator_share_bps: 10_000,
    },
    {
      creator: params.creator,
      config,
      asset,
      title_mint: titleMint,
      payment_mint: paymentMintAddress(),
      usdc_vault: usdcVault,
      title_vault: titleVault,
      creator_member: creatorMember,
      token_program: TOKEN_PROGRAM_ADDRESS,
      system_program: SYSTEM_PROGRAM_ADDRESS,
    },
  );
  return { instruction, asset, titleMint };
}

export async function buildJoinAsset(params: {
  buyer: Address;
  asset: Address;
  assetAccount: AssetAccount;
  sharesBps: number;
  payerSigner?: TransactionSigner | null;
}): Promise<Instruction[]> {
  const config = await findConfigPda();
  const creatorMember = await findMemberPda(
    params.asset,
    params.assetAccount.creator,
  );
  const buyerMember = await findMemberPda(params.asset, params.buyer);
  const buyerUsdc = await findAta(params.buyer);
  const creatorUsdc = await findAta(params.assetAccount.creator);
  const join = buildInstruction(
    "join_asset",
    { shares_bps: params.sharesBps },
    {
      buyer: params.buyer,
      config,
      asset: params.asset,
      creator_member: creatorMember,
      buyer_member: buyerMember,
      buyer_usdc: buyerUsdc,
      creator_usdc: creatorUsdc,
      token_program: TOKEN_PROGRAM_ADDRESS,
      system_program: SYSTEM_PROGRAM_ADDRESS,
    },
  );
  return [
    await createAtaInstruction(params.buyer, params.buyer, params.payerSigner),
    await createAtaInstruction(
      params.buyer,
      params.assetAccount.creator,
      params.payerSigner,
    ),
    join,
  ];
}

export async function buildActivateAsset(params: {
  authority: Address;
  asset: Address;
  creatorMember: Address;
}): Promise<Instruction> {
  const config = await findConfigPda();
  return buildInstruction(
    "activate_asset",
    {},
    {
      authority: params.authority,
      config,
      asset: params.asset,
      creator_member: params.creatorMember,
    },
  );
}

export async function buildDepositFunds(params: {
  owner: Address;
  asset: Address;
  member: Address;
  amount: bigint;
  payerSigner?: TransactionSigner | null;
}): Promise<Instruction[]> {
  const usdcVault = await findUsdcVaultPda(params.asset);
  const ownerUsdc = await findAta(params.owner);
  return [
    await createAtaInstruction(params.owner, params.owner, params.payerSigner),
    buildInstruction(
      "deposit_funds",
      { amount: bn(params.amount) },
      {
        owner: params.owner,
        asset: params.asset,
        member: params.member,
        owner_usdc: ownerUsdc,
        usdc_vault: usdcVault,
        token_program: TOKEN_PROGRAM_ADDRESS,
      },
    ),
  ];
}

export async function buildProposeExpense(params: {
  proposer: Address;
  asset: Address;
  assetAccount: AssetAccount;
  proposerMember: Address;
  amount: bigint;
  payee: Address;
  category: string;
  receiptHash: number[];
}): Promise<Instruction> {
  const expense = await findExpensePda(
    params.asset,
    params.assetAccount.expenseIndex,
  );
  const usdcVault = await findUsdcVaultPda(params.asset);
  return buildInstruction(
    "propose_expense",
    {
      amount: bn(params.amount),
      payee: pubkeyArg(params.payee),
      category: params.category,
      receipt_hash: params.receiptHash,
    },
    {
      proposer: params.proposer,
      asset: params.asset,
      proposer_member: params.proposerMember,
      expense,
      usdc_vault: usdcVault,
      system_program: SYSTEM_PROGRAM_ADDRESS,
    },
  );
}

export async function buildApproveExpense(params: {
  approver: Address;
  asset: Address;
  approverMember: Address;
  expense: Address;
  payee: Address;
  payerSigner?: TransactionSigner | null;
}): Promise<Instruction[]> {
  const usdcVault = await findUsdcVaultPda(params.asset);
  const payeeUsdc = await findAta(params.payee);
  return [
    await createAtaInstruction(
      params.approver,
      params.payee,
      params.payerSigner,
    ),
    buildInstruction(
      "approve_expense",
      {},
      {
        approver: params.approver,
        asset: params.asset,
        approver_member: params.approverMember,
        expense: params.expense,
        payee_usdc: payeeUsdc,
        usdc_vault: usdcVault,
        token_program: TOKEN_PROGRAM_ADDRESS,
      },
    ),
  ];
}

export async function buildRequestBuyout(params: {
  seller: Address;
  asset: Address;
  sellerMember: Address;
  buyoutIndex: number;
  reservePrice: bigint;
  commitSeconds: number;
  revealSeconds: number;
}): Promise<{ instruction: Instruction; buyout: Address }> {
  const config = await findConfigPda();
  const buyout = await findBuyoutPda(params.asset, params.buyoutIndex);
  const instruction = buildInstruction(
    "request_buyout",
    {
      reserve_price: bn(params.reservePrice),
      commit_seconds: bn(params.commitSeconds),
      reveal_seconds: bn(params.revealSeconds),
    },
    {
      seller: params.seller,
      config,
      asset: params.asset,
      seller_member: params.sellerMember,
      buyout,
      system_program: SYSTEM_PROGRAM_ADDRESS,
    },
  );
  return { instruction, buyout };
}

export async function buildCommitBid(params: {
  bidder: Address;
  asset: Address;
  bidderMember: Address;
  buyout: Address;
  commitment: Uint8Array;
  escrowAmount: bigint;
  payerSigner?: TransactionSigner | null;
}): Promise<Instruction[]> {
  const config = await findConfigPda();
  const bid = await findBidPda(params.buyout, params.bidder);
  const bidVault = await findBidVaultPda(bid);
  const bidderUsdc = await findAta(params.bidder);
  return [
    await createAtaInstruction(params.bidder, params.bidder, params.payerSigner),
    buildInstruction(
      "commit_bid",
      {
        commitment: Array.from(params.commitment),
        escrow_amount: bn(params.escrowAmount),
      },
      {
        bidder: params.bidder,
        config,
        asset: params.asset,
        bidder_member: params.bidderMember,
        buyout: params.buyout,
        bid,
        payment_mint: paymentMintAddress(),
        bid_vault: bidVault,
        bidder_usdc: bidderUsdc,
        token_program: TOKEN_PROGRAM_ADDRESS,
        system_program: SYSTEM_PROGRAM_ADDRESS,
      },
    ),
  ];
}

export async function buildRevealBid(params: {
  bidder: Address;
  asset: Address;
  buyout: Address;
  bid: Address;
  amount: bigint;
  salt: Uint8Array;
}): Promise<Instruction> {
  return buildInstruction(
    "reveal_bid",
    { amount: bn(params.amount), salt: Array.from(params.salt) },
    {
      bidder: params.bidder,
      asset: params.asset,
      buyout: params.buyout,
      bid: params.bid,
    },
  );
}

export async function buildSettleBuyout(params: {
  settler: Address;
  config: ConfigAccount;
  asset: Address;
  buyout: BuyoutAccount;
  buyoutAddress: Address;
  sellerMember: MemberAccount;
  sellerMemberAddress: Address;
  winner: Address;
  winnerMemberAddress: Address;
  winningBid: BidAccount;
  winningBidAddress: Address;
}): Promise<Instruction> {
  const sellerUsdc = await findAta(params.buyout.seller);
  const winningBidVault = await findBidVaultPda(params.winningBidAddress);
  return buildInstruction(
    "settle_buyout",
    {},
    {
      settler: params.settler,
      config: await findConfigPda(),
      asset: params.asset,
      buyout: params.buyoutAddress,
      seller_member: params.sellerMemberAddress,
      seller_usdc: sellerUsdc,
      treasury: params.config.treasury,
      winner: params.winner,
      winner_member: params.winnerMemberAddress,
      winning_bid: params.winningBidAddress,
      winning_bid_vault: winningBidVault,
      token_program: TOKEN_PROGRAM_ADDRESS,
    },
  );
}

export async function buildExpireBuyout(params: {
  settler: Address;
  asset: Address;
  buyout: Address;
  sellerMember: Address;
}): Promise<Instruction> {
  return buildInstruction(
    "expire_buyout",
    {},
    {
      settler: params.settler,
      asset: params.asset,
      buyout: params.buyout,
      seller_member: params.sellerMember,
    },
  );
}

export async function buildCancelBuyout(params: {
  seller: Address;
  asset: Address;
  sellerMember: Address;
  buyout: Address;
}): Promise<Instruction> {
  return buildInstruction(
    "cancel_buyout",
    {},
    {
      seller: params.seller,
      asset: params.asset,
      seller_member: params.sellerMember,
      buyout: params.buyout,
    },
  );
}

export async function buildRefundBid(params: {
  bidder: Address;
  asset: Address;
  buyout: Address;
  bid: Address;
  payerSigner?: TransactionSigner | null;
}): Promise<Instruction[]> {
  const bidVault = await findBidVaultPda(params.bid);
  const bidderUsdc = await findAta(params.bidder);
  return [
    await createAtaInstruction(params.bidder, params.bidder, params.payerSigner),
    buildInstruction(
      "refund_bid",
      {},
      {
        bidder: params.bidder,
        asset: params.asset,
        buyout: params.buyout,
        bid: params.bid,
        bid_vault: bidVault,
        bidder_usdc: bidderUsdc,
        token_program: TOKEN_PROGRAM_ADDRESS,
      },
    ),
  ];
}

export async function buildProposeDissolution(params: {
  proposer: Address;
  asset: Address;
  proposerMember: Address;
  titleRecipient: Address;
}): Promise<{ instruction: Instruction; dissolution: Address }> {
  const config = await findConfigPda();
  const dissolution = await findDissolutionPda(params.asset);
  return {
    dissolution,
    instruction: buildInstruction(
      "propose_dissolution",
      { title_recipient: pubkeyArg(params.titleRecipient) },
      {
        proposer: params.proposer,
        config,
        asset: params.asset,
        proposer_member: params.proposerMember,
        dissolution,
        system_program: SYSTEM_PROGRAM_ADDRESS,
      },
    ),
  };
}

export async function buildApproveDissolution(params: {
  approver: Address;
  asset: Address;
  approverMember: Address;
  dissolution: Address;
}): Promise<Instruction> {
  return buildInstruction(
    "approve_dissolution",
    {},
    {
      approver: params.approver,
      asset: params.asset,
      approver_member: params.approverMember,
      dissolution: params.dissolution,
    },
  );
}

export async function buildExecuteDissolution(params: {
  executor: Address;
  asset: Address;
  assetAccount: AssetAccount;
  dissolution: Address;
  titleRecipient: Address;
  payerSigner?: TransactionSigner | null;
}): Promise<Instruction[]> {
  const config = await findConfigPda();
  const recipientTitleAccount = await findAtaForMint(
    params.titleRecipient,
    params.assetAccount.titleMint,
  );
  return [
    await createAtaForMintInstruction(
      params.executor,
      params.titleRecipient,
      params.assetAccount.titleMint,
      params.payerSigner,
    ),
    buildInstruction(
      "execute_dissolution",
      {},
      {
        executor: params.executor,
        config,
        asset: params.asset,
        dissolution: params.dissolution,
        title_vault: params.assetAccount.titleVault,
        title_recipient: params.titleRecipient,
        recipient_title_account: recipientTitleAccount,
        usdc_vault: params.assetAccount.usdcVault,
        token_program: TOKEN_PROGRAM_ADDRESS,
      },
    ),
  ];
}

export async function buildClaimDissolutionProceeds(params: {
  owner: Address;
  asset: Address;
  assetAccount: AssetAccount;
  dissolution: Address;
  member: Address;
  payerSigner?: TransactionSigner | null;
}): Promise<Instruction[]> {
  const usdcVault = await findUsdcVaultPda(params.asset);
  const ownerUsdc = await findAta(params.owner);
  return [
    await createAtaInstruction(params.owner, params.owner, params.payerSigner),
    buildInstruction(
      "claim_dissolution_proceeds",
      {},
      {
        owner: params.owner,
        asset: params.asset,
        dissolution: params.dissolution,
        member: params.member,
        usdc_vault: usdcVault,
        owner_usdc: ownerUsdc,
        token_program: TOKEN_PROGRAM_ADDRESS,
      },
    ),
  ];
}

export async function buildCancelDissolution(params: {
  proposer: Address;
  asset: Address;
  dissolution: Address;
}): Promise<Instruction> {
  return buildInstruction(
    "cancel_dissolution",
    {},
    {
      proposer: params.proposer,
      asset: params.asset,
      dissolution: params.dissolution,
    },
  );
}

export async function buildInitializeConfig(params: {
  admin: Address;
  treasury: Address;
  feeBps: number;
}): Promise<Instruction> {
  const config = await findConfigPda();
  return buildInstruction(
    "initialize_config",
    { fee_bps: params.feeBps },
    {
      admin: params.admin,
      config,
      treasury_mint: paymentMintAddress(),
      treasury: params.treasury,
      system_program: SYSTEM_PROGRAM_ADDRESS,
    },
  );
}

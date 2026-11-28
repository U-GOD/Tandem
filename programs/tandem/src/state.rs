use anchor_lang::prelude::*;

pub const BPS_DENOMINATOR: u16 = 10_000;
pub const MAX_MEMBERS: u16 = 8;
pub const MIN_CREATOR_SHARE_BPS: u16 = 1_000;
pub const MIN_WINDOW_SECONDS: i64 = 30;
pub const MAX_WINDOW_SECONDS: i64 = 7 * 24 * 60 * 60;
pub const BID_DOMAIN: &[u8] = b"tandem-bid-v1";

#[account]
#[derive(InitSpace)]
pub struct Config {
    pub admin: Pubkey,
    pub treasury: Pubkey,
    pub treasury_mint: Pubkey,
    pub fee_bps: u16,
    pub paused: bool,
    pub bump: u8,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq, InitSpace)]
pub enum AssetStatus {
    Funding,
    Active,
    Buyout,
    Dissolved,
}

#[account]
#[derive(InitSpace)]
pub struct Asset {
    pub creator: Pubkey,
    pub authority: Pubkey,
    pub title_mint: Pubkey,
    pub payment_mint: Pubkey,
    pub usdc_vault: Pubkey,
    pub title_vault: Pubkey,
    pub asset_nonce: u64,
    #[max_len(64)]
    pub name: String,
    #[max_len(32)]
    pub category: String,
    #[max_len(280)]
    pub description: String,
    #[max_len(200)]
    pub image_url: String,
    pub document_hash: [u8; 32],
    pub asset_value: u64,
    pub creator_min_share_bps: u16,
    pub member_count: u16,
    pub buyout_index: u32,
    pub expense_index: u32,
    pub status: AssetStatus,
    pub created_at: i64,
    pub bump: u8,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq, InitSpace)]
pub enum MemberStatus {
    Active,
    Exiting,
    Exited,
}

#[account]
#[derive(InitSpace)]
pub struct Member {
    pub asset: Pubkey,
    pub owner: Pubkey,
    pub share_bps: u16,
    pub contributed: u64,
    pub joined_at: i64,
    pub status: MemberStatus,
    pub bump: u8,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq, InitSpace)]
pub enum BuyoutStatus {
    Committing,
    Revealing,
    Settled,
    Cancelled,
}

#[account]
#[derive(InitSpace)]
pub struct Buyout {
    pub asset: Pubkey,
    pub index: u32,
    pub seller: Pubkey,
    pub seller_share_bps: u16,
    pub reserve_price: u64,
    pub commit_deadline: i64,
    pub reveal_deadline: i64,
    pub highest_bidder: Option<Pubkey>,
    pub highest_amount: u64,
    pub bid_count: u16,
    pub status: BuyoutStatus,
    pub created_at: i64,
    pub bump: u8,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq, InitSpace)]
pub enum BidStatus {
    Committed,
    Revealed,
    Won,
    Refunded,
}

#[account]
#[derive(InitSpace)]
pub struct Bid {
    pub buyout: Pubkey,
    pub bidder: Pubkey,
    pub commitment: [u8; 32],
    pub escrow_amount: u64,
    pub revealed_amount: u64,
    pub status: BidStatus,
    pub bump: u8,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq, InitSpace)]
pub enum ExpenseStatus {
    Pending,
    Paid,
    Rejected,
}

#[account]
#[derive(InitSpace)]
pub struct Expense {
    pub asset: Pubkey,
    pub index: u32,
    pub proposer: Pubkey,
    pub payee: Pubkey,
    pub amount: u64,
    #[max_len(32)]
    pub category: String,
    pub receipt_hash: [u8; 32],
    #[max_len(8)]
    pub approvals: Vec<Pubkey>,
    pub approval_weight_bps: u16,
    pub status: ExpenseStatus,
    pub created_at: i64,
    pub bump: u8,
}

#[account]
#[derive(InitSpace)]
pub struct Dissolution {
    pub asset: Pubkey,
    pub proposer: Pubkey,
    pub title_recipient: Pubkey,
    #[max_len(8)]
    pub approvals: Vec<Pubkey>,
    pub approval_weight_bps: u16,
    pub vault_snapshot: u64,
    pub claimed_weight_bps: u16,
    pub executed: bool,
    pub created_at: i64,
    pub executed_at: i64,
    pub bump: u8,
}

#[event]
pub struct AssetCreated {
    pub asset: Pubkey,
    pub creator: Pubkey,
    pub title_mint: Pubkey,
    pub payment_mint: Pubkey,
    pub asset_value: u64,
    pub creator_share_bps: u16,
}

#[event]
pub struct SharesPurchased {
    pub asset: Pubkey,
    pub buyer: Pubkey,
    pub shares_bps: u16,
    pub cost: u64,
}

#[event]
pub struct AssetActivated {
    pub asset: Pubkey,
    pub authority: Pubkey,
}

#[event]
pub struct MetadataUpdated {
    pub asset: Pubkey,
    pub authority: Pubkey,
    pub document_hash: [u8; 32],
}

#[event]
pub struct FundsDeposited {
    pub asset: Pubkey,
    pub member: Pubkey,
    pub amount: u64,
}

#[event]
pub struct ExpenseProposed {
    pub asset: Pubkey,
    pub expense: Pubkey,
    pub proposer: Pubkey,
    pub amount: u64,
}

#[event]
pub struct ExpenseApproved {
    pub expense: Pubkey,
    pub approver: Pubkey,
    pub approval_weight_bps: u16,
}

#[event]
pub struct ExpensePaid {
    pub expense: Pubkey,
    pub payee: Pubkey,
    pub amount: u64,
}

#[event]
pub struct BuyoutRequested {
    pub asset: Pubkey,
    pub buyout: Pubkey,
    pub seller: Pubkey,
    pub reserve_price: u64,
    pub commit_deadline: i64,
    pub reveal_deadline: i64,
}

#[event]
pub struct BuyoutCancelled {
    pub asset: Pubkey,
    pub buyout: Pubkey,
    pub seller: Pubkey,
}

#[event]
pub struct BidCommitted {
    pub buyout: Pubkey,
    pub bidder: Pubkey,
    pub commitment: [u8; 32],
}

#[event]
pub struct BidRevealed {
    pub buyout: Pubkey,
    pub bidder: Pubkey,
    pub amount: u64,
}

#[event]
pub struct BuyoutSettled {
    pub asset: Pubkey,
    pub buyout: Pubkey,
    pub seller: Pubkey,
    pub winner: Pubkey,
    pub amount: u64,
    pub fee: u64,
    pub shares_bps: u16,
}

#[event]
pub struct BidRefunded {
    pub buyout: Pubkey,
    pub bidder: Pubkey,
    pub amount: u64,
}

#[event]
pub struct DissolutionProposed {
    pub asset: Pubkey,
    pub dissolution: Pubkey,
    pub proposer: Pubkey,
    pub title_recipient: Pubkey,
    pub approval_weight_bps: u16,
}

#[event]
pub struct DissolutionApproved {
    pub dissolution: Pubkey,
    pub approver: Pubkey,
    pub approval_weight_bps: u16,
}

#[event]
pub struct DissolutionExecuted {
    pub asset: Pubkey,
    pub dissolution: Pubkey,
    pub title_recipient: Pubkey,
    pub vault_snapshot: u64,
}

#[event]
pub struct DissolutionCancelled {
    pub asset: Pubkey,
    pub dissolution: Pubkey,
    pub proposer: Pubkey,
}

#[event]
pub struct DissolutionClaimed {
    pub asset: Pubkey,
    pub dissolution: Pubkey,
    pub member: Pubkey,
    pub amount: u64,
    pub claimed_weight_bps: u16,
}

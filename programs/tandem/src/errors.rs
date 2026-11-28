use anchor_lang::prelude::*;

#[error_code]
pub enum TandemError {
    #[msg("The config is paused")]
    Paused,
    #[msg("Invalid fee")]
    InvalidFee,
    #[msg("Invalid string length")]
    InvalidStringLength,
    #[msg("Invalid share amount")]
    InvalidShareAmount,
    #[msg("Insufficient shares available")]
    InsufficientShares,
    #[msg("The asset is not funding")]
    AssetNotFunding,
    #[msg("The asset is not active")]
    AssetNotActive,
    #[msg("The asset has too many members")]
    TooManyMembers,
    #[msg("The signer is not a member")]
    NotAMember,
    #[msg("The member is not active")]
    MemberNotActive,
    #[msg("Unauthorized")]
    Unauthorized,
    #[msg("Invalid payment mint")]
    InvalidMint,
    #[msg("Invalid token account")]
    InvalidTokenAccount,
    #[msg("Math overflow")]
    MathOverflow,
    #[msg("Invalid deadline window")]
    InvalidDeadline,
    #[msg("The buyout is not active")]
    BuyoutNotActive,
    #[msg("The buyout is closed")]
    BuyoutClosed,
    #[msg("The seller cannot bid")]
    SellerCannotBid,
    #[msg("The bid is below the reserve")]
    BidTooLow,
    #[msg("The bid exceeds the escrow")]
    BidExceedsEscrow,
    #[msg("Invalid bid commitment")]
    InvalidCommitment,
    #[msg("The bid was already revealed")]
    AlreadyRevealed,
    #[msg("The member already approved")]
    AlreadyApproved,
    #[msg("The expense is too large")]
    ExpenseTooLarge,
    #[msg("The expense is already paid")]
    ExpenseAlreadyPaid,
    #[msg("No highest bid")]
    NoHighestBid,
    #[msg("The winner is not an active member")]
    WinnerNotMember,
    #[msg("The bid is not refundable")]
    BidNotRefundable,
    #[msg("Shares would overflow")]
    ShareOverflow,
    #[msg("The asset is not in a valid status")]
    InvalidStatus,
    #[msg("The vault has insufficient funds")]
    InsufficientVaultFunds,
    #[msg("The dissolution is not approved")]
    DissolutionNotApproved,
    #[msg("The dissolution is already executed")]
    DissolutionAlreadyExecuted,
    #[msg("The dissolution is not executed")]
    DissolutionNotExecuted,
    #[msg("The title account does not match the asset")]
    InvalidTitleAccount,
    #[msg("Invalid title recipient")]
    InvalidTitleRecipient,
}

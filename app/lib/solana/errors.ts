const messages: Record<string, string> = {
  Paused: "New tandems and exits are paused by the program admin.",
  InvalidFee: "The configured fee is outside the allowed range.",
  InvalidStringLength: "One of the text fields is too long.",
  InvalidShareAmount: "The share amount must be greater than zero.",
  InsufficientShares: "The creator cannot sell that many shares.",
  AssetNotFunding: "This asset is no longer accepting new shares.",
  AssetNotActive: "This asset is not active yet.",
  TooManyMembers: "This tandem already has the maximum number of members.",
  NotAMember: "This wallet is not a member of the tandem.",
  MemberNotActive: "This member is not active.",
  Unauthorized: "This wallet is not allowed to perform that action.",
  InvalidMint: "The token mint does not match this tandem.",
  InvalidTokenAccount: "The token account does not belong to this tandem.",
  MathOverflow: "The amount is too large to process.",
  InvalidDeadline: "The commit and reveal windows must be between 30 seconds and 7 days.",
  BuyoutNotActive: "The exit market is not open yet.",
  BuyoutClosed: "This exit window has closed.",
  SellerCannotBid: "The seller cannot bid on their own exit.",
  BidTooLow: "Your bid is below the seller's reserve.",
  BidExceedsEscrow: "The revealed amount is higher than your escrow.",
  InvalidCommitment: "The amount and salt do not match your sealed bid.",
  AlreadyRevealed: "This bid was already revealed.",
  AlreadyApproved: "This member already approved the expense.",
  ExpenseTooLarge: "The expense is larger than the maintenance vault.",
  ExpenseAlreadyPaid: "This expense was already paid.",
  NoHighestBid: "There is no valid bid to settle.",
  WinnerNotMember: "The winning bidder is not an active member.",
  BidNotRefundable: "This bid cannot be refunded yet.",
  ShareOverflow: "The share transfer would exceed 100 percent.",
  InvalidStatus: "The tandem is not in the right state for this action.",
  InsufficientVaultFunds: "The maintenance vault does not have enough devUSDC.",
  DissolutionNotApproved: "More than half of the cap table must approve before the title can move.",
  DissolutionAlreadyExecuted: "This dissolution has already been executed.",
  DissolutionNotExecuted: "The title has not been transferred yet.",
  InvalidTitleAccount: "The title token account does not match this tandem.",
  InvalidTitleRecipient: "Enter a valid title recipient.",
};

export function humanizeError(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error ?? "");
  const code = raw.match(/Error Code:\s*([A-Za-z0-9_]+)/)?.[1];
  if (code && messages[code]) return messages[code];

  if (/user rejected|user denied|rejected the request/i.test(raw)) {
    return "The wallet rejected the transaction. Nothing was sent.";
  }
  if (/insufficient lamports|insufficient funds for fee/i.test(raw)) {
    return "This wallet does not have enough SOL to pay the transaction fee.";
  }
  if (/blockhash not found|block height exceeded/i.test(raw)) {
    return "The transaction expired before it was confirmed. Try again.";
  }
  if (/failed to fetch|network request failed|timed out/i.test(raw)) {
    return "The RPC did not respond. Check the connection and try again.";
  }

  const firstLine = raw.split("\n").find((line) => line.trim().length > 0);
  if (firstLine && firstLine.length <= 180) return firstLine;
  return "The transaction failed. Open the technical details for the program output.";
}

export function rawError(error: unknown): string {
  return error instanceof Error ? error.message : String(error ?? "");
}

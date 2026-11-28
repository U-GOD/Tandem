use anchor_lang::prelude::*;
use anchor_spl::token::{self, CloseAccount, Mint, MintTo, Token, TokenAccount, Transfer};
use sha2::{Digest, Sha256};

pub mod errors;
pub mod state;

use errors::TandemError;
use state::*;

declare_id!("HyASuMve8qLDqzgB42qAafskMX14NBWZRMf1atTEmtpe");

#[program]
pub mod tandem {
    use super::*;

    pub fn initialize_config(ctx: Context<InitializeConfig>, fee_bps: u16) -> Result<()> {
        require!(fee_bps <= 1_000, TandemError::InvalidFee);
        let config = &mut ctx.accounts.config;
        config.admin = ctx.accounts.admin.key();
        config.treasury = ctx.accounts.treasury.key();
        config.treasury_mint = ctx.accounts.treasury_mint.key();
        config.fee_bps = fee_bps;
        config.paused = false;
        config.bump = ctx.bumps.config;
        Ok(())
    }

    pub fn set_paused(ctx: Context<SetPaused>, paused: bool) -> Result<()> {
        ctx.accounts.config.paused = paused;
        Ok(())
    }

    pub fn create_asset(
        ctx: Context<CreateAsset>,
        asset_nonce: u64,
        name: String,
        category: String,
        description: String,
        image_url: String,
        document_hash: [u8; 32],
        asset_value: u64,
        creator_share_bps: u16,
    ) -> Result<()> {
        require!(!ctx.accounts.config.paused, TandemError::Paused);
        check_len(&name, 64)?;
        check_len(&category, 32)?;
        check_len(&description, 280)?;
        check_len(&image_url, 200)?;
        require!(asset_value > 0, TandemError::InvalidShareAmount);
        require!(
            creator_share_bps >= MIN_CREATOR_SHARE_BPS && creator_share_bps <= BPS_DENOMINATOR,
            TandemError::InvalidShareAmount
        );
        require!(
            ctx.accounts.payment_mint.key() == ctx.accounts.config.treasury_mint,
            TandemError::InvalidMint
        );

        let asset_key = ctx.accounts.asset.key();
        let creator_key = ctx.accounts.creator.key();
        let title_mint_key = ctx.accounts.title_mint.key();
        let payment_mint_key = ctx.accounts.payment_mint.key();
        let usdc_vault_key = ctx.accounts.usdc_vault.key();
        let title_vault_key = ctx.accounts.title_vault.key();
        let now = Clock::get()?.unix_timestamp;

        let asset = &mut ctx.accounts.asset;
        asset.creator = creator_key;
        asset.authority = creator_key;
        asset.title_mint = title_mint_key;
        asset.payment_mint = payment_mint_key;
        asset.usdc_vault = usdc_vault_key;
        asset.title_vault = title_vault_key;
        asset.asset_nonce = asset_nonce;
        asset.name = name;
        asset.category = category;
        asset.description = description;
        asset.image_url = image_url;
        asset.document_hash = document_hash;
        asset.asset_value = asset_value;
        asset.creator_min_share_bps = MIN_CREATOR_SHARE_BPS;
        asset.member_count = 1;
        asset.buyout_index = 0;
        asset.expense_index = 0;
        asset.status = AssetStatus::Funding;
        asset.created_at = now;
        asset.bump = ctx.bumps.asset;

        let creator_member = &mut ctx.accounts.creator_member;
        creator_member.asset = asset_key;
        creator_member.owner = creator_key;
        creator_member.share_bps = creator_share_bps;
        creator_member.contributed = 0;
        creator_member.joined_at = now;
        creator_member.status = MemberStatus::Active;
        creator_member.bump = ctx.bumps.creator_member;

        let asset_seeds: &[&[u8]] = &[
            b"asset".as_ref(),
            creator_key.as_ref(),
            &asset_nonce.to_le_bytes(),
            &[ctx.bumps.asset],
        ];
        token::mint_to(
            CpiContext::new_with_signer(
                ctx.accounts.token_program.key(),
                MintTo {
                    mint: ctx.accounts.title_mint.to_account_info(),
                    to: ctx.accounts.title_vault.to_account_info(),
                    authority: ctx.accounts.asset.to_account_info(),
                },
                &[asset_seeds],
            ),
            1,
        )?;

        emit!(AssetCreated {
            asset: asset_key,
            creator: creator_key,
            title_mint: title_mint_key,
            payment_mint: payment_mint_key,
            asset_value,
            creator_share_bps,
        });
        Ok(())
    }

    pub fn join_asset(ctx: Context<JoinAsset>, shares_bps: u16) -> Result<()> {
        require!(!ctx.accounts.config.paused, TandemError::Paused);
        require!(shares_bps > 0, TandemError::InvalidShareAmount);

        let asset = &mut ctx.accounts.asset;
        require!(
            asset.status == AssetStatus::Funding,
            TandemError::AssetNotFunding
        );
        require!(asset.member_count < MAX_MEMBERS, TandemError::TooManyMembers);
        require!(
            ctx.accounts.buyer.key() != asset.creator,
            TandemError::Unauthorized
        );

        let creator_share = ctx.accounts.creator_member.share_bps;
        require!(
            shares_bps <= creator_share,
            TandemError::InsufficientShares
        );
        require!(
            creator_share
                .checked_sub(shares_bps)
                .ok_or(TandemError::MathOverflow)?
                >= asset.creator_min_share_bps,
            TandemError::InsufficientShares
        );

        let cost = share_cost(asset.asset_value, shares_bps)?;
        let asset_key = asset.key();
        let buyer_key = ctx.accounts.buyer.key();
        let now = Clock::get()?.unix_timestamp;

        token::transfer(
            CpiContext::new(
                ctx.accounts.token_program.key(),
                Transfer {
                    from: ctx.accounts.buyer_usdc.to_account_info(),
                    to: ctx.accounts.creator_usdc.to_account_info(),
                    authority: ctx.accounts.buyer.to_account_info(),
                },
            ),
            cost,
        )?;

        ctx.accounts.creator_member.share_bps = creator_share
            .checked_sub(shares_bps)
            .ok_or(TandemError::MathOverflow)?;

        let buyer_member = &mut ctx.accounts.buyer_member;
        buyer_member.asset = asset_key;
        buyer_member.owner = buyer_key;
        buyer_member.share_bps = shares_bps;
        buyer_member.contributed = cost;
        buyer_member.joined_at = now;
        buyer_member.status = MemberStatus::Active;
        buyer_member.bump = ctx.bumps.buyer_member;

        asset.member_count = asset
            .member_count
            .checked_add(1)
            .ok_or(TandemError::MathOverflow)?;

        emit!(SharesPurchased {
            asset: asset_key,
            buyer: buyer_key,
            shares_bps,
            cost,
        });
        Ok(())
    }

    pub fn activate_asset(ctx: Context<ActivateAsset>) -> Result<()> {
        require!(!ctx.accounts.config.paused, TandemError::Paused);
        require!(
            ctx.accounts.asset.status == AssetStatus::Funding,
            TandemError::AssetNotFunding
        );
        require!(
            ctx.accounts.asset.member_count >= 2,
            TandemError::InvalidStatus
        );
        require!(
            ctx.accounts.creator_member.share_bps
                >= ctx.accounts.asset.creator_min_share_bps,
            TandemError::InsufficientShares
        );
        ctx.accounts.asset.status = AssetStatus::Active;
        emit!(AssetActivated {
            asset: ctx.accounts.asset.key(),
            authority: ctx.accounts.authority.key(),
        });
        Ok(())
    }

    pub fn update_asset_metadata(
        ctx: Context<UpdateAssetMetadata>,
        name: String,
        description: String,
        image_url: String,
        document_hash: [u8; 32],
    ) -> Result<()> {
        check_len(&name, 64)?;
        check_len(&description, 280)?;
        check_len(&image_url, 200)?;
        require!(
            ctx.accounts.asset.status != AssetStatus::Dissolved,
            TandemError::InvalidStatus
        );
        let asset = &mut ctx.accounts.asset;
        asset.name = name;
        asset.description = description;
        asset.image_url = image_url;
        asset.document_hash = document_hash;
        emit!(MetadataUpdated {
            asset: asset.key(),
            authority: ctx.accounts.authority.key(),
            document_hash,
        });
        Ok(())
    }

    pub fn deposit_funds(ctx: Context<DepositFunds>, amount: u64) -> Result<()> {
        require!(amount > 0, TandemError::InvalidShareAmount);
        require!(
            ctx.accounts.asset.status != AssetStatus::Dissolved,
            TandemError::InvalidStatus
        );
        token::transfer(
            CpiContext::new(
                ctx.accounts.token_program.key(),
                Transfer {
                    from: ctx.accounts.owner_usdc.to_account_info(),
                    to: ctx.accounts.usdc_vault.to_account_info(),
                    authority: ctx.accounts.owner.to_account_info(),
                },
            ),
            amount,
        )?;
        emit!(FundsDeposited {
            asset: ctx.accounts.asset.key(),
            member: ctx.accounts.owner.key(),
            amount,
        });
        Ok(())
    }

    pub fn propose_expense(
        ctx: Context<ProposeExpense>,
        amount: u64,
        payee: Pubkey,
        category: String,
        receipt_hash: [u8; 32],
    ) -> Result<()> {
        check_len(&category, 32)?;
        require!(amount > 0, TandemError::InvalidShareAmount);
        require!(
            ctx.accounts.asset.status == AssetStatus::Active
                || ctx.accounts.asset.status == AssetStatus::Buyout,
            TandemError::InvalidStatus
        );
        require!(
            ctx.accounts.usdc_vault.amount >= amount,
            TandemError::InsufficientVaultFunds
        );

        let expense_key = ctx.accounts.expense.key();
        let asset_key = ctx.accounts.asset.key();
        let now = Clock::get()?.unix_timestamp;
        let index = ctx.accounts.asset.expense_index;
        let proposer_key = ctx.accounts.proposer.key();

        let expense = &mut ctx.accounts.expense;
        expense.asset = asset_key;
        expense.index = index;
        expense.proposer = proposer_key;
        expense.payee = payee;
        expense.amount = amount;
        expense.category = category;
        expense.receipt_hash = receipt_hash;
        expense.approvals = Vec::new();
        expense.approval_weight_bps = 0;
        expense.status = ExpenseStatus::Pending;
        expense.created_at = now;
        expense.bump = ctx.bumps.expense;

        ctx.accounts.asset.expense_index = ctx
            .accounts
            .asset
            .expense_index
            .checked_add(1)
            .ok_or(TandemError::MathOverflow)?;

        emit!(ExpenseProposed {
            asset: asset_key,
            expense: expense_key,
            proposer: proposer_key,
            amount,
        });
        Ok(())
    }

    pub fn approve_expense(ctx: Context<ApproveExpense>) -> Result<()> {
        require!(
            ctx.accounts.expense.status == ExpenseStatus::Pending,
            TandemError::ExpenseAlreadyPaid
        );
        require!(
            !ctx.accounts
                .expense
                .approvals
                .contains(&ctx.accounts.approver.key()),
            TandemError::AlreadyApproved
        );
        require!(
            ctx.accounts.expense.approvals.len() < 8,
            TandemError::TooManyMembers
        );

        let approver_key = ctx.accounts.approver.key();
        let share_bps = ctx.accounts.approver_member.share_bps;
        let expense = &mut ctx.accounts.expense;
        expense.approvals.push(approver_key);
        expense.approval_weight_bps = expense
            .approval_weight_bps
            .checked_add(share_bps)
            .ok_or(TandemError::MathOverflow)?;

        emit!(ExpenseApproved {
            expense: expense.key(),
            approver: approver_key,
            approval_weight_bps: expense.approval_weight_bps,
        });

        if expense.approval_weight_bps > (BPS_DENOMINATOR / 2) {
            require!(
                ctx.accounts.usdc_vault.amount >= expense.amount,
                TandemError::InsufficientVaultFunds
            );
            let asset_nonce_bytes = ctx.accounts.asset.asset_nonce.to_le_bytes();
            let asset_seeds: &[&[u8]] = &[
                b"asset".as_ref(),
                ctx.accounts.asset.creator.as_ref(),
                asset_nonce_bytes.as_ref(),
                &[ctx.accounts.asset.bump],
            ];
            token::transfer(
                CpiContext::new_with_signer(
                    ctx.accounts.token_program.key(),
                    Transfer {
                        from: ctx.accounts.usdc_vault.to_account_info(),
                        to: ctx.accounts.payee_usdc.to_account_info(),
                        authority: ctx.accounts.asset.to_account_info(),
                    },
                    &[asset_seeds],
                ),
                expense.amount,
            )?;
            expense.status = ExpenseStatus::Paid;
            emit!(ExpensePaid {
                expense: expense.key(),
                payee: expense.payee,
                amount: expense.amount,
            });
        }
        Ok(())
    }

    pub fn request_buyout(
        ctx: Context<RequestBuyout>,
        reserve_price: u64,
        commit_seconds: i64,
        reveal_seconds: i64,
    ) -> Result<()> {
        require!(!ctx.accounts.config.paused, TandemError::Paused);
        require!(reserve_price > 0, TandemError::InvalidShareAmount);
        require!(
            commit_seconds >= MIN_WINDOW_SECONDS && commit_seconds <= MAX_WINDOW_SECONDS,
            TandemError::InvalidDeadline
        );
        require!(
            reveal_seconds >= MIN_WINDOW_SECONDS && reveal_seconds <= MAX_WINDOW_SECONDS,
            TandemError::InvalidDeadline
        );
        require!(
            ctx.accounts.asset.status == AssetStatus::Active,
            TandemError::AssetNotActive
        );
        require!(
            ctx.accounts.seller_member.share_bps > 0,
            TandemError::InvalidShareAmount
        );

        let asset_key = ctx.accounts.asset.key();
        let seller_key = ctx.accounts.seller.key();
        let seller_share = ctx.accounts.seller_member.share_bps;
        let index = ctx.accounts.asset.buyout_index;
        let now = Clock::get()?.unix_timestamp;
        let commit_deadline = now
            .checked_add(commit_seconds)
            .ok_or(TandemError::MathOverflow)?;
        let reveal_deadline = commit_deadline
            .checked_add(reveal_seconds)
            .ok_or(TandemError::MathOverflow)?;

        let buyout = &mut ctx.accounts.buyout;
        buyout.asset = asset_key;
        buyout.index = index;
        buyout.seller = seller_key;
        buyout.seller_share_bps = seller_share;
        buyout.reserve_price = reserve_price;
        buyout.commit_deadline = commit_deadline;
        buyout.reveal_deadline = reveal_deadline;
        buyout.highest_bidder = None;
        buyout.highest_amount = 0;
        buyout.bid_count = 0;
        buyout.status = BuyoutStatus::Committing;
        buyout.created_at = now;
        buyout.bump = ctx.bumps.buyout;

        ctx.accounts.seller_member.status = MemberStatus::Exiting;
        ctx.accounts.asset.buyout_index = index
            .checked_add(1)
            .ok_or(TandemError::MathOverflow)?;
        ctx.accounts.asset.status = AssetStatus::Buyout;

        emit!(BuyoutRequested {
            asset: asset_key,
            buyout: buyout.key(),
            seller: seller_key,
            reserve_price,
            commit_deadline,
            reveal_deadline,
        });
        Ok(())
    }

    pub fn cancel_buyout(ctx: Context<CancelBuyout>) -> Result<()> {
        let now = Clock::get()?.unix_timestamp;
        require!(
            ctx.accounts.buyout.status == BuyoutStatus::Committing
                || ctx.accounts.buyout.status == BuyoutStatus::Revealing,
            TandemError::BuyoutClosed
        );
        require!(
            ctx.accounts.buyout.bid_count == 0,
            TandemError::BuyoutNotActive
        );
        require!(
            now < ctx.accounts.buyout.reveal_deadline,
            TandemError::BuyoutClosed
        );

        ctx.accounts.buyout.status = BuyoutStatus::Cancelled;
        ctx.accounts.seller_member.status = MemberStatus::Active;
        ctx.accounts.asset.status = AssetStatus::Active;

        emit!(BuyoutCancelled {
            asset: ctx.accounts.asset.key(),
            buyout: ctx.accounts.buyout.key(),
            seller: ctx.accounts.seller.key(),
        });
        Ok(())
    }

    pub fn commit_bid(
        ctx: Context<CommitBid>,
        commitment: [u8; 32],
        escrow_amount: u64,
    ) -> Result<()> {
        require!(!ctx.accounts.config.paused, TandemError::Paused);
        let now = Clock::get()?.unix_timestamp;
        require!(
            ctx.accounts.buyout.status == BuyoutStatus::Committing,
            TandemError::BuyoutClosed
        );
        require!(
            now < ctx.accounts.buyout.commit_deadline,
            TandemError::BuyoutClosed
        );
        require!(
            ctx.accounts.bidder.key() != ctx.accounts.buyout.seller,
            TandemError::SellerCannotBid
        );
        require!(
            escrow_amount >= ctx.accounts.buyout.reserve_price,
            TandemError::BidTooLow
        );

        let buyout_key = ctx.accounts.buyout.key();
        let bidder_key = ctx.accounts.bidder.key();
        let bid = &mut ctx.accounts.bid;
        bid.buyout = buyout_key;
        bid.bidder = bidder_key;
        bid.commitment = commitment;
        bid.escrow_amount = escrow_amount;
        bid.revealed_amount = 0;
        bid.status = BidStatus::Committed;
        bid.bump = ctx.bumps.bid;

        ctx.accounts.buyout.bid_count = ctx
            .accounts
            .buyout
            .bid_count
            .checked_add(1)
            .ok_or(TandemError::MathOverflow)?;

        token::transfer(
            CpiContext::new(
                ctx.accounts.token_program.key(),
                Transfer {
                    from: ctx.accounts.bidder_usdc.to_account_info(),
                    to: ctx.accounts.bid_vault.to_account_info(),
                    authority: ctx.accounts.bidder.to_account_info(),
                },
            ),
            escrow_amount,
        )?;

        emit!(BidCommitted {
            buyout: buyout_key,
            bidder: bidder_key,
            commitment,
        });
        Ok(())
    }

    pub fn reveal_bid(ctx: Context<RevealBid>, amount: u64, salt: [u8; 32]) -> Result<()> {
        let now = Clock::get()?.unix_timestamp;
        require!(
            ctx.accounts.buyout.status == BuyoutStatus::Committing
                || ctx.accounts.buyout.status == BuyoutStatus::Revealing,
            TandemError::BuyoutClosed
        );
        require!(
            now >= ctx.accounts.buyout.commit_deadline,
            TandemError::BuyoutNotActive
        );
        require!(
            now < ctx.accounts.buyout.reveal_deadline,
            TandemError::BuyoutClosed
        );
        require!(
            ctx.accounts.bid.status == BidStatus::Committed,
            TandemError::AlreadyRevealed
        );
        require!(
            amount >= ctx.accounts.buyout.reserve_price,
            TandemError::BidTooLow
        );
        require!(
            amount <= ctx.accounts.bid.escrow_amount,
            TandemError::BidExceedsEscrow
        );

        let expected = bid_commitment(
            amount,
            &salt,
            &ctx.accounts.bidder.key(),
            &ctx.accounts.buyout.key(),
        );
        require!(
            expected == ctx.accounts.bid.commitment,
            TandemError::InvalidCommitment
        );

        ctx.accounts.bid.revealed_amount = amount;
        ctx.accounts.bid.status = BidStatus::Revealed;
        ctx.accounts.buyout.status = BuyoutStatus::Revealing;

        if amount > ctx.accounts.buyout.highest_amount {
            ctx.accounts.buyout.highest_amount = amount;
            ctx.accounts.buyout.highest_bidder = Some(ctx.accounts.bidder.key());
        }

        emit!(BidRevealed {
            buyout: ctx.accounts.buyout.key(),
            bidder: ctx.accounts.bidder.key(),
            amount,
        });
        Ok(())
    }

    pub fn settle_buyout(ctx: Context<SettleBuyout>) -> Result<()> {
        let now = Clock::get()?.unix_timestamp;
        require!(
            now >= ctx.accounts.buyout.reveal_deadline,
            TandemError::BuyoutNotActive
        );
        require!(
            ctx.accounts.buyout.status == BuyoutStatus::Committing
                || ctx.accounts.buyout.status == BuyoutStatus::Revealing,
            TandemError::BuyoutClosed
        );
        require!(
            ctx.accounts.asset.status == AssetStatus::Buyout,
            TandemError::InvalidStatus
        );
        require!(
            ctx.accounts.seller_member.status == MemberStatus::Exiting,
            TandemError::MemberNotActive
        );
        require!(
            ctx.accounts.winner_member.status == MemberStatus::Active,
            TandemError::WinnerNotMember
        );
        require!(
            ctx.accounts.winning_bid.status == BidStatus::Revealed,
            TandemError::InvalidStatus
        );
        require!(
            ctx.accounts.winning_bid.revealed_amount == ctx.accounts.buyout.highest_amount,
            TandemError::NoHighestBid
        );
        require!(
            ctx.accounts.winning_bid.bidder == ctx.accounts.winner.key(),
            TandemError::Unauthorized
        );

        let amount = ctx.accounts.buyout.highest_amount;
        let fee_bps = ctx.accounts.config.fee_bps;
        let fee = bps_amount(amount, fee_bps)?;
        let seller_amount = amount.checked_sub(fee).ok_or(TandemError::MathOverflow)?;
        let seller_key = ctx.accounts.buyout.seller;
        let winner_key = ctx.accounts.winner.key();
        let buyout_key = ctx.accounts.buyout.key();
        let seller_share = ctx.accounts.seller_member.share_bps;
        let bid_bump = ctx.accounts.winning_bid.bump;

        let bid_seeds: &[&[u8]] = &[
            b"bid".as_ref(),
            buyout_key.as_ref(),
            winner_key.as_ref(),
            &[bid_bump],
        ];
        let signer = &[bid_seeds];

        if seller_amount > 0 {
            token::transfer(
                CpiContext::new_with_signer(
                    ctx.accounts.token_program.key(),
                    Transfer {
                        from: ctx.accounts.winning_bid_vault.to_account_info(),
                        to: ctx.accounts.seller_usdc.to_account_info(),
                        authority: ctx.accounts.winning_bid.to_account_info(),
                    },
                    signer,
                ),
                seller_amount,
            )?;
        }
        if fee > 0 {
            token::transfer(
                CpiContext::new_with_signer(
                    ctx.accounts.token_program.key(),
                    Transfer {
                        from: ctx.accounts.winning_bid_vault.to_account_info(),
                        to: ctx.accounts.treasury.to_account_info(),
                        authority: ctx.accounts.winning_bid.to_account_info(),
                    },
                    signer,
                ),
                fee,
            )?;
        }

        let new_winner_share = ctx
            .accounts
            .winner_member
            .share_bps
            .checked_add(seller_share)
            .ok_or(TandemError::ShareOverflow)?;
        require!(
            new_winner_share <= BPS_DENOMINATOR,
            TandemError::ShareOverflow
        );
        ctx.accounts.winner_member.share_bps = new_winner_share;
        ctx.accounts.seller_member.share_bps = 0;
        ctx.accounts.seller_member.status = MemberStatus::Exited;
        ctx.accounts.winning_bid.status = BidStatus::Won;
        ctx.accounts.buyout.status = BuyoutStatus::Settled;
        ctx.accounts.buyout.highest_bidder = Some(winner_key);
        ctx.accounts.asset.status = AssetStatus::Active;
        if ctx.accounts.asset.authority == seller_key {
            ctx.accounts.asset.authority = winner_key;
        }

        emit!(BuyoutSettled {
            asset: ctx.accounts.asset.key(),
            buyout: ctx.accounts.buyout.key(),
            seller: seller_key,
            winner: winner_key,
            amount,
            fee,
            shares_bps: seller_share,
        });
        Ok(())
    }

    pub fn expire_buyout(ctx: Context<ExpireBuyout>) -> Result<()> {
        let now = Clock::get()?.unix_timestamp;
        require!(
            now >= ctx.accounts.buyout.reveal_deadline,
            TandemError::BuyoutNotActive
        );
        require!(
            ctx.accounts.buyout.status == BuyoutStatus::Committing
                || ctx.accounts.buyout.status == BuyoutStatus::Revealing,
            TandemError::BuyoutClosed
        );
        require!(
            ctx.accounts.buyout.highest_bidder.is_none(),
            TandemError::NoHighestBid
        );
        require!(
            ctx.accounts.seller_member.status == MemberStatus::Exiting,
            TandemError::MemberNotActive
        );

        ctx.accounts.buyout.status = BuyoutStatus::Cancelled;
        ctx.accounts.seller_member.status = MemberStatus::Active;
        ctx.accounts.asset.status = AssetStatus::Active;

        emit!(BuyoutCancelled {
            asset: ctx.accounts.asset.key(),
            buyout: ctx.accounts.buyout.key(),
            seller: ctx.accounts.buyout.seller,
        });
        Ok(())
    }

    pub fn refund_bid(ctx: Context<RefundBid>) -> Result<()> {
        let now = Clock::get()?.unix_timestamp;
        let settled = ctx.accounts.buyout.status == BuyoutStatus::Settled
            || ctx.accounts.buyout.status == BuyoutStatus::Cancelled;
        let unrevealed = ctx.accounts.bid.status == BidStatus::Committed
            && now >= ctx.accounts.buyout.reveal_deadline;
        let winner_remainder = ctx.accounts.bid.status == BidStatus::Won
            && ctx.accounts.buyout.status == BuyoutStatus::Settled;
        require!(
            settled || unrevealed || winner_remainder,
            TandemError::BidNotRefundable
        );

        let refund_amount = ctx.accounts.bid_vault.amount;
        let buyout_key = ctx.accounts.buyout.key();
        let bidder_key = ctx.accounts.bidder.key();
        let bid_bump = ctx.accounts.bid.bump;
        if refund_amount > 0 {
            let bid_seeds: &[&[u8]] = &[
                b"bid".as_ref(),
                buyout_key.as_ref(),
                bidder_key.as_ref(),
                &[bid_bump],
            ];
            token::transfer(
                CpiContext::new_with_signer(
                    ctx.accounts.token_program.key(),
                    Transfer {
                        from: ctx.accounts.bid_vault.to_account_info(),
                        to: ctx.accounts.bidder_usdc.to_account_info(),
                        authority: ctx.accounts.bid.to_account_info(),
                    },
                    &[bid_seeds],
                ),
                refund_amount,
            )?;
        }

        let bid_seeds: &[&[u8]] = &[
            b"bid".as_ref(),
            buyout_key.as_ref(),
            bidder_key.as_ref(),
            &[bid_bump],
        ];
        token::close_account(CpiContext::new_with_signer(
            ctx.accounts.token_program.key(),
            CloseAccount {
                account: ctx.accounts.bid_vault.to_account_info(),
                destination: ctx.accounts.bidder.to_account_info(),
                authority: ctx.accounts.bid.to_account_info(),
            },
            &[bid_seeds],
        ))?;

        emit!(BidRefunded {
            buyout: ctx.accounts.buyout.key(),
            bidder: ctx.accounts.bidder.key(),
            amount: refund_amount,
        });
        Ok(())
    }

    pub fn propose_dissolution(
        ctx: Context<ProposeDissolution>,
        title_recipient: Pubkey,
    ) -> Result<()> {
        require!(!ctx.accounts.config.paused, TandemError::Paused);
        require!(
            ctx.accounts.asset.status == AssetStatus::Active,
            TandemError::AssetNotActive
        );
        require!(
            title_recipient != Pubkey::default(),
            TandemError::InvalidTitleRecipient
        );
        let proposer_member = &ctx.accounts.proposer_member;
        require!(
            proposer_member.status == MemberStatus::Active && proposer_member.share_bps > 0,
            TandemError::MemberNotActive
        );

        let asset_key = ctx.accounts.asset.key();
        let proposer_key = ctx.accounts.proposer.key();
        let dissolution = &mut ctx.accounts.dissolution;
        dissolution.asset = asset_key;
        dissolution.proposer = proposer_key;
        dissolution.title_recipient = title_recipient;
        dissolution.approvals = vec![proposer_key];
        dissolution.approval_weight_bps = proposer_member.share_bps;
        dissolution.vault_snapshot = 0;
        dissolution.claimed_weight_bps = 0;
        dissolution.executed = false;
        dissolution.created_at = Clock::get()?.unix_timestamp;
        dissolution.executed_at = 0;
        dissolution.bump = ctx.bumps.dissolution;

        emit!(DissolutionProposed {
            asset: asset_key,
            dissolution: dissolution.key(),
            proposer: proposer_key,
            title_recipient,
            approval_weight_bps: dissolution.approval_weight_bps,
        });
        Ok(())
    }

    pub fn approve_dissolution(ctx: Context<ApproveDissolution>) -> Result<()> {
        require!(
            ctx.accounts.asset.status == AssetStatus::Active,
            TandemError::AssetNotActive
        );
        require!(
            !ctx.accounts.dissolution.executed,
            TandemError::DissolutionAlreadyExecuted
        );
        require!(
            !ctx.accounts
                .dissolution
                .approvals
                .contains(&ctx.accounts.approver.key()),
            TandemError::AlreadyApproved
        );
        require!(
            ctx.accounts.dissolution.approvals.len() < 8,
            TandemError::TooManyMembers
        );
        require!(
            ctx.accounts.approver_member.status == MemberStatus::Active
                && ctx.accounts.approver_member.share_bps > 0,
            TandemError::MemberNotActive
        );

        let approver_key = ctx.accounts.approver.key();
        let share_bps = ctx.accounts.approver_member.share_bps;
        let dissolution = &mut ctx.accounts.dissolution;
        dissolution.approvals.push(approver_key);
        dissolution.approval_weight_bps = dissolution
            .approval_weight_bps
            .checked_add(share_bps)
            .ok_or(TandemError::MathOverflow)?;

        emit!(DissolutionApproved {
            dissolution: dissolution.key(),
            approver: approver_key,
            approval_weight_bps: dissolution.approval_weight_bps,
        });
        Ok(())
    }

    pub fn execute_dissolution(ctx: Context<ExecuteDissolution>) -> Result<()> {
        require!(!ctx.accounts.config.paused, TandemError::Paused);
        require!(
            ctx.accounts.asset.status == AssetStatus::Active,
            TandemError::AssetNotActive
        );
        require!(
            !ctx.accounts.dissolution.executed,
            TandemError::DissolutionAlreadyExecuted
        );
        require!(
            ctx.accounts.dissolution.approval_weight_bps > (BPS_DENOMINATOR / 2),
            TandemError::DissolutionNotApproved
        );
        require_keys_eq!(
            ctx.accounts.dissolution.title_recipient,
            ctx.accounts.title_recipient.key(),
            TandemError::InvalidTitleRecipient
        );
        require!(
            ctx.accounts.title_vault.amount >= 1,
            TandemError::InvalidTitleAccount
        );

        let asset_key = ctx.accounts.asset.key();
        let dissolution_key = ctx.accounts.dissolution.key();
        let title_recipient = ctx.accounts.title_recipient.key();
        let vault_snapshot = ctx.accounts.usdc_vault.amount;
        let asset_nonce_bytes = ctx.accounts.asset.asset_nonce.to_le_bytes();
        let asset_seeds: &[&[u8]] = &[
            b"asset".as_ref(),
            ctx.accounts.asset.creator.as_ref(),
            asset_nonce_bytes.as_ref(),
            &[ctx.accounts.asset.bump],
        ];

        token::transfer(
            CpiContext::new_with_signer(
                ctx.accounts.token_program.key(),
                Transfer {
                    from: ctx.accounts.title_vault.to_account_info(),
                    to: ctx.accounts.recipient_title_account.to_account_info(),
                    authority: ctx.accounts.asset.to_account_info(),
                },
                &[asset_seeds],
            ),
            1,
        )?;

        let dissolution = &mut ctx.accounts.dissolution;
        dissolution.vault_snapshot = vault_snapshot;
        dissolution.executed = true;
        dissolution.executed_at = Clock::get()?.unix_timestamp;
        ctx.accounts.asset.status = AssetStatus::Dissolved;

        emit!(DissolutionExecuted {
            asset: asset_key,
            dissolution: dissolution_key,
            title_recipient,
            vault_snapshot,
        });
        Ok(())
    }

    pub fn claim_dissolution_proceeds(ctx: Context<ClaimDissolutionProceeds>) -> Result<()> {
        require!(
            ctx.accounts.asset.status == AssetStatus::Dissolved,
            TandemError::InvalidStatus
        );
        require!(
            ctx.accounts.dissolution.executed,
            TandemError::DissolutionNotExecuted
        );
        require!(
            ctx.accounts.member.status == MemberStatus::Active,
            TandemError::MemberNotActive
        );

        let share_bps = ctx.accounts.member.share_bps;
        require!(share_bps > 0, TandemError::InvalidShareAmount);
        let claimed_weight_bps = ctx
            .accounts
            .dissolution
            .claimed_weight_bps
            .checked_add(share_bps)
            .ok_or(TandemError::ShareOverflow)?;
        require!(
            claimed_weight_bps <= BPS_DENOMINATOR,
            TandemError::ShareOverflow
        );

        let amount = if claimed_weight_bps == BPS_DENOMINATOR {
            ctx.accounts.usdc_vault.amount
        } else {
            bps_amount(ctx.accounts.dissolution.vault_snapshot, share_bps)?
        };
        if amount > 0 {
            require!(
                ctx.accounts.usdc_vault.amount >= amount,
                TandemError::InsufficientVaultFunds
            );
            let asset_nonce_bytes = ctx.accounts.asset.asset_nonce.to_le_bytes();
            let asset_seeds: &[&[u8]] = &[
                b"asset".as_ref(),
                ctx.accounts.asset.creator.as_ref(),
                asset_nonce_bytes.as_ref(),
                &[ctx.accounts.asset.bump],
            ];
            token::transfer(
                CpiContext::new_with_signer(
                    ctx.accounts.token_program.key(),
                    Transfer {
                        from: ctx.accounts.usdc_vault.to_account_info(),
                        to: ctx.accounts.owner_usdc.to_account_info(),
                        authority: ctx.accounts.asset.to_account_info(),
                    },
                    &[asset_seeds],
                ),
                amount,
            )?;
        }

        ctx.accounts.dissolution.claimed_weight_bps = claimed_weight_bps;
        ctx.accounts.member.share_bps = 0;
        ctx.accounts.member.status = MemberStatus::Exited;

        emit!(DissolutionClaimed {
            asset: ctx.accounts.asset.key(),
            dissolution: ctx.accounts.dissolution.key(),
            member: ctx.accounts.member.key(),
            amount,
            claimed_weight_bps,
        });
        Ok(())
    }

    pub fn cancel_dissolution(ctx: Context<CancelDissolution>) -> Result<()> {
        require!(
            !ctx.accounts.dissolution.executed,
            TandemError::DissolutionAlreadyExecuted
        );
        emit!(DissolutionCancelled {
            asset: ctx.accounts.asset.key(),
            dissolution: ctx.accounts.dissolution.key(),
            proposer: ctx.accounts.proposer.key(),
        });
        Ok(())
    }
}

fn check_len(value: &str, max: usize) -> Result<()> {
    require!(
        value.as_bytes().len() <= max,
        TandemError::InvalidStringLength
    );
    Ok(())
}

fn bps_amount(amount: u64, bps: u16) -> Result<u64> {
    let value = (amount as u128)
        .checked_mul(bps as u128)
        .ok_or(TandemError::MathOverflow)?
        / BPS_DENOMINATOR as u128;
    u64::try_from(value).map_err(|_| TandemError::MathOverflow.into())
}

fn share_cost(asset_value: u64, shares_bps: u16) -> Result<u64> {
    bps_amount(asset_value, shares_bps)
}

fn bid_commitment(amount: u64, salt: &[u8; 32], bidder: &Pubkey, buyout: &Pubkey) -> [u8; 32] {
    let mut hasher = Sha256::new();
    hasher.update(BID_DOMAIN);
    hasher.update(amount.to_le_bytes());
    hasher.update(salt);
    hasher.update(bidder.as_ref());
    hasher.update(buyout.as_ref());
    let result = hasher.finalize();
    let mut commitment = [0u8; 32];
    commitment.copy_from_slice(&result);
    commitment
}

#[derive(Accounts)]
pub struct InitializeConfig<'info> {
    #[account(mut)]
    pub admin: Signer<'info>,
    #[account(
        init,
        payer = admin,
        space = 8 + Config::INIT_SPACE,
        seeds = [b"config"],
        bump
    )]
    pub config: Account<'info, Config>,
    pub treasury_mint: Account<'info, Mint>,
    #[account(token::mint = treasury_mint)]
    pub treasury: Account<'info, TokenAccount>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct SetPaused<'info> {
    pub admin: Signer<'info>,
    #[account(
        mut,
        has_one = admin,
        seeds = [b"config"],
        bump = config.bump
    )]
    pub config: Account<'info, Config>,
}

#[derive(Accounts)]
#[instruction(asset_nonce: u64)]
pub struct CreateAsset<'info> {
    #[account(mut)]
    pub creator: Signer<'info>,
    #[account(seeds = [b"config"], bump = config.bump)]
    pub config: Account<'info, Config>,
    #[account(
        init,
        payer = creator,
        space = 8 + Asset::INIT_SPACE,
        seeds = [b"asset", creator.key().as_ref(), &asset_nonce.to_le_bytes()],
        bump
    )]
    pub asset: Account<'info, Asset>,
    #[account(
        init,
        payer = creator,
        mint::decimals = 0,
        mint::authority = asset,
        seeds = [b"title_mint", asset.key().as_ref()],
        bump
    )]
    pub title_mint: Account<'info, Mint>,
    pub payment_mint: Account<'info, Mint>,
    #[account(
        init,
        payer = creator,
        token::mint = payment_mint,
        token::authority = asset,
        seeds = [b"usdc_vault", asset.key().as_ref()],
        bump
    )]
    pub usdc_vault: Account<'info, TokenAccount>,
    #[account(
        init,
        payer = creator,
        token::mint = title_mint,
        token::authority = asset,
        seeds = [b"title_vault", asset.key().as_ref()],
        bump
    )]
    pub title_vault: Account<'info, TokenAccount>,
    #[account(
        init,
        payer = creator,
        space = 8 + Member::INIT_SPACE,
        seeds = [b"member", asset.key().as_ref(), creator.key().as_ref()],
        bump
    )]
    pub creator_member: Account<'info, Member>,
    pub token_program: Program<'info, Token>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct JoinAsset<'info> {
    #[account(mut)]
    pub buyer: Signer<'info>,
    #[account(seeds = [b"config"], bump = config.bump)]
    pub config: Account<'info, Config>,
    #[account(
        mut,
        seeds = [b"asset", asset.creator.as_ref(), &asset.asset_nonce.to_le_bytes()],
        bump = asset.bump
    )]
    pub asset: Account<'info, Asset>,
    #[account(
        mut,
        seeds = [b"member", asset.key().as_ref(), asset.creator.as_ref()],
        bump
    )]
    pub creator_member: Account<'info, Member>,
    #[account(
        init,
        payer = buyer,
        space = 8 + Member::INIT_SPACE,
        seeds = [b"member", asset.key().as_ref(), buyer.key().as_ref()],
        bump
    )]
    pub buyer_member: Account<'info, Member>,
    #[account(
        mut,
        token::mint = asset.payment_mint,
        token::authority = buyer
    )]
    pub buyer_usdc: Account<'info, TokenAccount>,
    #[account(
        mut,
        token::mint = asset.payment_mint,
        token::authority = asset.creator
    )]
    pub creator_usdc: Account<'info, TokenAccount>,
    pub token_program: Program<'info, Token>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct ActivateAsset<'info> {
    pub authority: Signer<'info>,
    #[account(seeds = [b"config"], bump = config.bump)]
    pub config: Account<'info, Config>,
    #[account(
        mut,
        has_one = authority,
        seeds = [b"asset", asset.creator.as_ref(), &asset.asset_nonce.to_le_bytes()],
        bump = asset.bump
    )]
    pub asset: Account<'info, Asset>,
    #[account(
        seeds = [b"member", asset.key().as_ref(), authority.key().as_ref()],
        bump
    )]
    pub creator_member: Account<'info, Member>,
}

#[derive(Accounts)]
pub struct UpdateAssetMetadata<'info> {
    pub authority: Signer<'info>,
    #[account(mut, has_one = authority)]
    pub asset: Account<'info, Asset>,
}

#[derive(Accounts)]
pub struct DepositFunds<'info> {
    #[account(mut)]
    pub owner: Signer<'info>,
    pub asset: Account<'info, Asset>,
    #[account(
        seeds = [b"member", asset.key().as_ref(), owner.key().as_ref()],
        bump,
        constraint = member.status == MemberStatus::Active @ TandemError::MemberNotActive
    )]
    pub member: Account<'info, Member>,
    #[account(
        mut,
        token::mint = asset.payment_mint,
        token::authority = owner
    )]
    pub owner_usdc: Account<'info, TokenAccount>,
    #[account(
        mut,
        address = asset.usdc_vault,
        token::mint = asset.payment_mint,
        token::authority = asset
    )]
    pub usdc_vault: Account<'info, TokenAccount>,
    pub token_program: Program<'info, Token>,
}

#[derive(Accounts)]
pub struct ProposeExpense<'info> {
    #[account(mut)]
    pub proposer: Signer<'info>,
    #[account(mut)]
    pub asset: Account<'info, Asset>,
    #[account(
        seeds = [b"member", asset.key().as_ref(), proposer.key().as_ref()],
        bump,
        constraint = proposer_member.status == MemberStatus::Active @ TandemError::MemberNotActive
    )]
    pub proposer_member: Account<'info, Member>,
    #[account(
        init,
        payer = proposer,
        space = 8 + Expense::INIT_SPACE,
        seeds = [b"expense", asset.key().as_ref(), &asset.expense_index.to_le_bytes()],
        bump
    )]
    pub expense: Account<'info, Expense>,
    #[account(
        address = asset.usdc_vault,
        token::mint = asset.payment_mint,
        token::authority = asset
    )]
    pub usdc_vault: Account<'info, TokenAccount>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct ApproveExpense<'info> {
    pub approver: Signer<'info>,
    pub asset: Account<'info, Asset>,
    #[account(
        seeds = [b"member", asset.key().as_ref(), approver.key().as_ref()],
        bump,
        constraint = approver_member.status == MemberStatus::Active @ TandemError::MemberNotActive
    )]
    pub approver_member: Account<'info, Member>,
    #[account(mut, has_one = asset)]
    pub expense: Account<'info, Expense>,
    #[account(
        mut,
        token::mint = asset.payment_mint,
        token::authority = expense.payee
    )]
    pub payee_usdc: Account<'info, TokenAccount>,
    #[account(
        mut,
        address = asset.usdc_vault,
        token::mint = asset.payment_mint,
        token::authority = asset
    )]
    pub usdc_vault: Account<'info, TokenAccount>,
    pub token_program: Program<'info, Token>,
}

#[derive(Accounts)]
pub struct RequestBuyout<'info> {
    #[account(mut)]
    pub seller: Signer<'info>,
    #[account(seeds = [b"config"], bump = config.bump)]
    pub config: Account<'info, Config>,
    #[account(mut)]
    pub asset: Account<'info, Asset>,
    #[account(
        mut,
        seeds = [b"member", asset.key().as_ref(), seller.key().as_ref()],
        bump,
        constraint = seller_member.status == MemberStatus::Active @ TandemError::MemberNotActive
    )]
    pub seller_member: Account<'info, Member>,
    #[account(
        init,
        payer = seller,
        space = 8 + Buyout::INIT_SPACE,
        seeds = [b"buyout", asset.key().as_ref(), &asset.buyout_index.to_le_bytes()],
        bump
    )]
    pub buyout: Account<'info, Buyout>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct CancelBuyout<'info> {
    pub seller: Signer<'info>,
    #[account(mut)]
    pub asset: Account<'info, Asset>,
    #[account(
        mut,
        seeds = [b"member", asset.key().as_ref(), seller.key().as_ref()],
        bump,
        constraint = seller_member.status == MemberStatus::Exiting @ TandemError::MemberNotActive
    )]
    pub seller_member: Account<'info, Member>,
    #[account(mut, has_one = asset, has_one = seller)]
    pub buyout: Account<'info, Buyout>,
}

#[derive(Accounts)]
pub struct CommitBid<'info> {
    #[account(mut)]
    pub bidder: Signer<'info>,
    #[account(seeds = [b"config"], bump = config.bump)]
    pub config: Account<'info, Config>,
    pub asset: Account<'info, Asset>,
    #[account(
        seeds = [b"member", asset.key().as_ref(), bidder.key().as_ref()],
        bump,
        constraint = bidder_member.status == MemberStatus::Active @ TandemError::MemberNotActive
    )]
    pub bidder_member: Account<'info, Member>,
    #[account(mut, has_one = asset)]
    pub buyout: Account<'info, Buyout>,
    #[account(
        init,
        payer = bidder,
        space = 8 + Bid::INIT_SPACE,
        seeds = [b"bid", buyout.key().as_ref(), bidder.key().as_ref()],
        bump
    )]
    pub bid: Account<'info, Bid>,
    #[account(constraint = payment_mint.key() == asset.payment_mint @ TandemError::InvalidMint)]
    pub payment_mint: Account<'info, Mint>,
    #[account(
        init,
        payer = bidder,
        token::mint = payment_mint,
        token::authority = bid,
        seeds = [b"bid_vault", bid.key().as_ref()],
        bump
    )]
    pub bid_vault: Account<'info, TokenAccount>,
    #[account(
        mut,
        token::mint = asset.payment_mint,
        token::authority = bidder
    )]
    pub bidder_usdc: Account<'info, TokenAccount>,
    pub token_program: Program<'info, Token>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct RevealBid<'info> {
    pub bidder: Signer<'info>,
    pub asset: Account<'info, Asset>,
    #[account(mut, has_one = asset)]
    pub buyout: Account<'info, Buyout>,
    #[account(
        mut,
        seeds = [b"bid", buyout.key().as_ref(), bidder.key().as_ref()],
        bump,
        has_one = buyout,
        has_one = bidder
    )]
    pub bid: Account<'info, Bid>,
}

#[derive(Accounts)]
pub struct SettleBuyout<'info> {
    pub settler: Signer<'info>,
    #[account(seeds = [b"config"], bump = config.bump)]
    pub config: Account<'info, Config>,
    #[account(mut)]
    pub asset: Account<'info, Asset>,
    #[account(mut, has_one = asset)]
    pub buyout: Account<'info, Buyout>,
    #[account(
        mut,
        seeds = [b"member", asset.key().as_ref(), buyout.seller.as_ref()],
        bump,
        has_one = asset,
        constraint = seller_member.owner == buyout.seller @ TandemError::Unauthorized
    )]
    pub seller_member: Account<'info, Member>,
    #[account(
        mut,
        token::mint = asset.payment_mint,
        token::authority = buyout.seller
    )]
    pub seller_usdc: Account<'info, TokenAccount>,
    #[account(
        mut,
        address = config.treasury,
        token::mint = asset.payment_mint
    )]
    pub treasury: Account<'info, TokenAccount>,
    /// CHECK: must be the highest bidder recorded on the buyout
    #[account(constraint = Some(winner.key()) == buyout.highest_bidder @ TandemError::NoHighestBid)]
    pub winner: UncheckedAccount<'info>,
    #[account(
        mut,
        seeds = [b"member", asset.key().as_ref(), winner.key().as_ref()],
        bump,
        constraint = winner_member.owner == winner.key() @ TandemError::WinnerNotMember,
        constraint = winner_member.status == MemberStatus::Active @ TandemError::WinnerNotMember
    )]
    pub winner_member: Account<'info, Member>,
    #[account(
        mut,
        seeds = [b"bid", buyout.key().as_ref(), winner.key().as_ref()],
        bump,
        has_one = buyout,
        constraint = winning_bid.bidder == winner.key() @ TandemError::Unauthorized
    )]
    pub winning_bid: Account<'info, Bid>,
    #[account(
        mut,
        seeds = [b"bid_vault", winning_bid.key().as_ref()],
        bump,
        token::mint = asset.payment_mint,
        token::authority = winning_bid
    )]
    pub winning_bid_vault: Account<'info, TokenAccount>,
    pub token_program: Program<'info, Token>,
}

#[derive(Accounts)]
pub struct ExpireBuyout<'info> {
    pub settler: Signer<'info>,
    #[account(mut)]
    pub asset: Account<'info, Asset>,
    #[account(mut, has_one = asset)]
    pub buyout: Account<'info, Buyout>,
    #[account(
        mut,
        seeds = [b"member", asset.key().as_ref(), buyout.seller.as_ref()],
        bump,
        has_one = asset,
        constraint = seller_member.owner == buyout.seller @ TandemError::Unauthorized
    )]
    pub seller_member: Account<'info, Member>,
}

#[derive(Accounts)]
pub struct RefundBid<'info> {
    #[account(mut)]
    pub bidder: Signer<'info>,
    pub asset: Account<'info, Asset>,
    pub buyout: Account<'info, Buyout>,
    #[account(
        mut,
        seeds = [b"bid", buyout.key().as_ref(), bidder.key().as_ref()],
        bump,
        has_one = buyout,
        constraint = bid.bidder == bidder.key() @ TandemError::Unauthorized,
        close = bidder
    )]
    pub bid: Account<'info, Bid>,
    #[account(
        mut,
        seeds = [b"bid_vault", bid.key().as_ref()],
        bump,
        token::mint = asset.payment_mint,
        token::authority = bid
    )]
    pub bid_vault: Account<'info, TokenAccount>,
    #[account(
        mut,
        token::mint = asset.payment_mint,
        token::authority = bidder
    )]
    pub bidder_usdc: Account<'info, TokenAccount>,
    pub token_program: Program<'info, Token>,
}

#[derive(Accounts)]
pub struct ProposeDissolution<'info> {
    #[account(mut)]
    pub proposer: Signer<'info>,
    #[account(seeds = [b"config"], bump = config.bump)]
    pub config: Account<'info, Config>,
    pub asset: Account<'info, Asset>,
    #[account(
        seeds = [b"member", asset.key().as_ref(), proposer.key().as_ref()],
        bump = proposer_member.bump,
        has_one = asset
    )]
    pub proposer_member: Account<'info, Member>,
    #[account(
        init,
        payer = proposer,
        space = 8 + Dissolution::INIT_SPACE,
        seeds = [b"dissolution", asset.key().as_ref()],
        bump
    )]
    pub dissolution: Account<'info, Dissolution>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct ApproveDissolution<'info> {
    pub approver: Signer<'info>,
    pub asset: Account<'info, Asset>,
    #[account(
        seeds = [b"member", asset.key().as_ref(), approver.key().as_ref()],
        bump = approver_member.bump,
        has_one = asset
    )]
    pub approver_member: Account<'info, Member>,
    #[account(
        mut,
        seeds = [b"dissolution", asset.key().as_ref()],
        bump = dissolution.bump,
        has_one = asset
    )]
    pub dissolution: Account<'info, Dissolution>,
}

#[derive(Accounts)]
pub struct ExecuteDissolution<'info> {
    pub executor: Signer<'info>,
    #[account(seeds = [b"config"], bump = config.bump)]
    pub config: Account<'info, Config>,
    #[account(mut)]
    pub asset: Account<'info, Asset>,
    #[account(
        mut,
        seeds = [b"dissolution", asset.key().as_ref()],
        bump = dissolution.bump,
        has_one = asset
    )]
    pub dissolution: Account<'info, Dissolution>,
    #[account(
        mut,
        address = asset.title_vault,
        token::mint = asset.title_mint,
        token::authority = asset
    )]
    pub title_vault: Account<'info, TokenAccount>,
    /// CHECK: checked against the dissolution proposal and the recipient token account.
    pub title_recipient: UncheckedAccount<'info>,
    #[account(
        mut,
        token::mint = asset.title_mint,
        token::authority = title_recipient
    )]
    pub recipient_title_account: Account<'info, TokenAccount>,
    #[account(
        mut,
        address = asset.usdc_vault,
        token::mint = asset.payment_mint,
        token::authority = asset
    )]
    pub usdc_vault: Account<'info, TokenAccount>,
    pub token_program: Program<'info, Token>,
}

#[derive(Accounts)]
pub struct ClaimDissolutionProceeds<'info> {
    pub owner: Signer<'info>,
    pub asset: Account<'info, Asset>,
    #[account(
        mut,
        seeds = [b"dissolution", asset.key().as_ref()],
        bump = dissolution.bump,
        has_one = asset
    )]
    pub dissolution: Account<'info, Dissolution>,
    #[account(
        mut,
        seeds = [b"member", asset.key().as_ref(), owner.key().as_ref()],
        bump = member.bump,
        has_one = asset,
        has_one = owner
    )]
    pub member: Account<'info, Member>,
    #[account(
        mut,
        address = asset.usdc_vault,
        token::mint = asset.payment_mint,
        token::authority = asset
    )]
    pub usdc_vault: Account<'info, TokenAccount>,
    #[account(
        mut,
        token::mint = asset.payment_mint,
        token::authority = owner
    )]
    pub owner_usdc: Account<'info, TokenAccount>,
    pub token_program: Program<'info, Token>,
}

#[derive(Accounts)]
pub struct CancelDissolution<'info> {
    #[account(mut)]
    pub proposer: Signer<'info>,
    pub asset: Account<'info, Asset>,
    #[account(
        mut,
        seeds = [b"dissolution", asset.key().as_ref()],
        bump = dissolution.bump,
        has_one = asset,
        has_one = proposer,
        close = proposer
    )]
    pub dissolution: Account<'info, Dissolution>,
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn bps_amount_rounds_down() {
        assert_eq!(bps_amount(1_000, 1).unwrap(), 0);
        assert_eq!(bps_amount(10_001, 1).unwrap(), 1);
        assert_eq!(bps_amount(3_000_000_000, 4_000).unwrap(), 1_200_000_000);
        assert_eq!(bps_amount(200_000_000, 7_000).unwrap(), 140_000_000);
    }

    #[test]
    fn bps_amount_rejects_overflow() {
        assert!(bps_amount(u64::MAX, u16::MAX).is_err());
    }

    #[test]
    fn share_cost_matches_asset_value() {
        assert_eq!(share_cost(3_000_000_000, 3_000).unwrap(), 900_000_000);
        assert_eq!(share_cost(1, 10_000).unwrap(), 1);
    }

    #[test]
    fn commitment_binds_amount_salt_bidder_and_buyout() {
        let salt = [7u8; 32];
        let bidder = Pubkey::new_from_array([1u8; 32]);
        let buyout = Pubkey::new_from_array([2u8; 32]);
        let base = bid_commitment(1_400_000_000, &salt, &bidder, &buyout);

        assert_eq!(
            base,
            bid_commitment(1_400_000_000, &salt, &bidder, &buyout)
        );
        assert_ne!(
            base,
            bid_commitment(1_400_000_001, &salt, &bidder, &buyout)
        );
        assert_ne!(
            base,
            bid_commitment(1_400_000_000, &[8u8; 32], &bidder, &buyout)
        );
        assert_ne!(
            base,
            bid_commitment(
                1_400_000_000,
                &salt,
                &Pubkey::new_from_array([3u8; 32]),
                &buyout
            )
        );
        assert_ne!(
            base,
            bid_commitment(
                1_400_000_000,
                &salt,
                &bidder,
                &Pubkey::new_from_array([4u8; 32])
            )
        );
    }

    #[test]
    fn string_length_is_bounded() {
        assert!(check_len("camper", 8).is_ok());
        assert!(check_len("a shared camper", 8).is_err());
    }
}

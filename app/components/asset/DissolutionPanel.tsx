"use client";

import { useEffect, useState } from "react";
import type { Address } from "@solana/kit";
import { address as toAddress } from "@solana/kit";
import { useSolana } from "@/app/providers";
import { useTransaction } from "@/app/transaction-provider";
import type { AssetAccount } from "@/lib/solana/accounts";
import type { DissolutionRow, MemberRow } from "@/lib/types";
import {
  buildApproveDissolution,
  buildCancelDissolution,
  buildClaimDissolutionProceeds,
  buildExecuteDissolution,
  buildProposeDissolution,
} from "@/lib/solana/instructions";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog, Dialog } from "@/components/ui/Dialog";
import { Field } from "@/components/ui/Field";
import { StatusStamp } from "@/components/ui/StatusStamp";
import { formatBps, formatDate, formatUsdc, shortAddress } from "@/lib/format";
import { PAYMENT_SYMBOL } from "@/lib/constants";

const THRESHOLD_BPS = 5_001;

function nameFor(
  names: Record<string, string>,
  value: string | null | undefined,
): string {
  if (!value) return "None";
  return names[value] ?? shortAddress(value, 4);
}

export function DissolutionPanel({
  asset,
  assetAddress,
  dissolution,
  members,
  myMember,
  vaultAmount,
  names,
}: {
  asset: AssetAccount;
  assetAddress: Address;
  dissolution: DissolutionRow | null;
  members: MemberRow[];
  myMember?: MemberRow;
  vaultAmount: bigint;
  names: Record<string, string>;
}) {
  const { address, payerSigner } = useSolana();
  const { run, pending } = useTransaction();
  const [proposeOpen, setProposeOpen] = useState(false);
  const [executeOpen, setExecuteOpen] = useState(false);
  const [claimOpen, setClaimOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [recipient, setRecipient] = useState("");
  const [recipientError, setRecipientError] = useState("");

  useEffect(() => {
    if (!proposeOpen) return;
    setRecipient(address ?? "");
    setRecipientError("");
  }, [proposeOpen, address]);

  const activeMembers = members
    .filter(
      (member) => member.data.shareBps > 0 && member.data.status === "Active",
    )
    .sort((a, b) => b.data.shareBps - a.data.shareBps);
  const approvals = dissolution?.data.approvals ?? [];
  const approvalWeight = dissolution?.data.approvalWeightBps ?? 0;
  const executed = Boolean(dissolution?.data.executed);
  const dissolvable = asset.status === "Active";
  const hasApproved = address ? approvals.includes(address) : false;

  const canPropose =
    !dissolution &&
    dissolvable &&
    Boolean(address) &&
    myMember?.data.status === "Active" &&
    myMember.data.shareBps > 0;
  const canApprove =
    Boolean(dissolution) &&
    !executed &&
    dissolvable &&
    Boolean(address) &&
    Boolean(myMember) &&
    myMember?.data.status === "Active" &&
    myMember.data.shareBps > 0 &&
    !hasApproved;
  const canExecute =
    Boolean(dissolution) &&
    !executed &&
    dissolvable &&
    approvalWeight > (THRESHOLD_BPS - 1) &&
    Boolean(address);
  const canClaim =
    Boolean(dissolution) &&
    executed &&
    asset.status === "Dissolved" &&
    Boolean(address) &&
    Boolean(myMember) &&
    myMember?.data.status === "Active" &&
    myMember.data.shareBps > 0;
  const canCancel =
    Boolean(dissolution) &&
    !executed &&
    Boolean(address) &&
    dissolution?.data.proposer === address;

  const claimedWeight = dissolution?.data.claimedWeightBps ?? 0;
  const complete = executed && claimedWeight >= 10_000;
  const claimShare = myMember?.data.shareBps ?? 0;
  const finalClaim = claimShare > 0 && claimedWeight + claimShare >= 10_000;
  const claimAmount = dissolution
    ? finalClaim
      ? vaultAmount
      : (dissolution.data.vaultSnapshot * BigInt(claimShare)) / 10_000n
    : 0n;

  const status = !dissolution
    ? "None"
    : complete
      ? "Complete"
      : executed
        ? "Executed"
        : approvalWeight > (THRESHOLD_BPS - 1)
          ? "Ready"
          : "Proposed";

  const propose = async () => {
    if (!address || !myMember) return;
    let parsed: Address;
    try {
      parsed = toAddress(recipient.trim());
    } catch {
      setRecipientError("Enter a valid Solana address.");
      return;
    }
    setRecipientError("");
    const { instruction } = await buildProposeDissolution({
      proposer: address,
      asset: assetAddress,
      proposerMember: myMember.address,
      titleRecipient: parsed,
    });
    try {
      await run("Propose dissolution", [instruction]);
      setProposeOpen(false);
    } catch {
      // The transaction receipt shows the failure.
    }
  };

  const approve = async () => {
    if (!address || !myMember || !dissolution) return;
    const instruction = await buildApproveDissolution({
      approver: address,
      asset: assetAddress,
      approverMember: myMember.address,
      dissolution: dissolution.address,
    });
    await run("Approve dissolution", [instruction]);
  };

  const execute = async () => {
    if (!address || !dissolution) return;
    const instructions = await buildExecuteDissolution({
      executor: address,
      asset: assetAddress,
      assetAccount: asset,
      dissolution: dissolution.address,
      titleRecipient: dissolution.data.titleRecipient,
      payerSigner,
    });
    try {
      await run("Execute dissolution", instructions);
      setExecuteOpen(false);
    } catch {
      // The transaction receipt shows the failure.
    }
  };

  const claim = async () => {
    if (!address || !myMember || !dissolution) return;
    const instructions = await buildClaimDissolutionProceeds({
      owner: address,
      asset: assetAddress,
      assetAccount: asset,
      dissolution: dissolution.address,
      member: myMember.address,
      payerSigner,
    });
    try {
      await run("Claim dissolution proceeds", instructions);
      setClaimOpen(false);
    } catch {
      // The transaction receipt shows the failure.
    }
  };

  const cancel = async () => {
    if (!address || !dissolution) return;
    const instruction = await buildCancelDissolution({
      proposer: address,
      asset: assetAddress,
      dissolution: dissolution.address,
    });
    try {
      await run("Cancel dissolution", [instruction]);
      setCancelOpen(false);
    } catch {
      // The transaction receipt shows the failure.
    }
  };

  if (asset.status === "Funding") return null;

  return (
    <section data-testid="dissolution-panel">
      <div className="flex items-end justify-between gap-4 border-b border-line pb-2 pr-1">
        <div>
          <p className="eyebrow">Whole-asset exit</p>
          <h2 className="mt-1 font-display text-[23px] tracking-[-0.03em]">
            Dissolution
          </h2>
        </div>
        {dissolution ? <StatusStamp status={status} /> : null}
      </div>

      {dissolution ? (
        <div className="grid gap-6 py-4 lg:grid-cols-[minmax(0,1fr)_280px]">
          <div>
            <dl className="grid grid-cols-2 gap-x-5 gap-y-3 sm:grid-cols-4">
              <div>
                <dt className="eyebrow">Proposer</dt>
                <dd className="mt-0.5 text-[11px]">
                  {nameFor(names, dissolution.data.proposer)}
                </dd>
              </div>
              <div>
                <dt className="eyebrow">Title recipient</dt>
                <dd className="mt-0.5 truncate text-[11px]">
                  {nameFor(names, dissolution.data.titleRecipient)}
                </dd>
              </div>
              <div>
                <dt className="eyebrow">Approval</dt>
                <dd className="mt-0.5 font-mono text-[11px]">
                  {formatBps(approvalWeight)}
                </dd>
              </div>
              <div>
                <dt className="eyebrow">
                  {executed ? "Vault snapshot" : "Proposed"}
                </dt>
                <dd className="mt-0.5 font-mono text-[11px]">
                  {executed
                    ? `${formatUsdc(dissolution.data.vaultSnapshot)} ${PAYMENT_SYMBOL}`
                    : formatDate(dissolution.data.createdAt)}
                </dd>
              </div>
            </dl>

            {!complete && activeMembers.length > 0 ? (
              <table className="data-table stack-table mt-5">
                <thead>
                  <tr>
                    <th>Member</th>
                    <th className="right">Share</th>
                    <th>Approval</th>
                  </tr>
                </thead>
                <tbody>
                  {activeMembers.map((member) => (
                    <tr key={member.address}>
                      <td data-label="Member" className="text-[12px]">
                        {nameFor(names, member.data.owner)}
                      </td>
                      <td data-label="Share" className="right font-mono">
                        {formatBps(member.data.shareBps)}
                      </td>
                      <td data-label="Approval">
                        {approvals.includes(member.data.owner) ? (
                          <StatusStamp status="Approved" compact />
                        ) : (
                          <span className="text-[9px] uppercase tracking-[0.08em] text-muted">
                            Pending
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : complete ? (
              <p className="mt-5 border-y border-line py-3 text-[11px] leading-relaxed text-muted">
                The cap table is closed. Every active member has claimed a
                pro-rata share of the vault, and the title NFT is outside the
                program.
              </p>
            ) : null}

            <p className="mt-3 max-w-[560px] text-[10px] leading-relaxed text-muted">
              Approval is weighted by share. The proposal can execute once more
              than half of the cap table approves. Execution transfers the
              program-held title NFT to the named recipient and snapshots the
              maintenance vault for pro-rata claims.
              {executed
                ? ` ${formatBps(claimedWeight)} of the cap table has claimed.`
                : ""}
            </p>
          </div>

          <div className="border border-line bg-paper p-3">
            <p className="eyebrow">Action</p>
            <p className="mt-1.5 text-[12px] font-medium">
              {complete
                ? "Dissolution complete."
                : executed
                  ? "Title transferred."
                  : approvalWeight > (THRESHOLD_BPS - 1)
                    ? "Approval threshold met."
                    : "Awaiting approvals."}
            </p>
            <p className="mt-1 text-[11px] leading-relaxed text-muted">
              {complete
                ? "Every active member has claimed their share of the vault."
                : executed
                  ? "Each active member can now claim a pro-rata share of the vault."
                  : `${formatBps(approvalWeight)} approves. More than 50.0% is required to execute.`}
            </p>

            <div className="mt-3 space-y-2">
              {canApprove ? (
                <Button
                  type="button"
                  className="w-full"
                  onClick={() => void approve()}
                  disabled={pending}
                  data-testid="approve-dissolution"
                >
                  Approve dissolution
                </Button>
              ) : null}
              {canExecute ? (
                <Button
                  type="button"
                  variant="seal"
                  className="w-full"
                  onClick={() => setExecuteOpen(true)}
                  disabled={pending}
                  data-testid="execute-dissolution"
                >
                  Transfer title and dissolve
                </Button>
              ) : null}
              {canClaim ? (
                <Button
                  type="button"
                  variant="secondary"
                  className="w-full"
                  onClick={() => setClaimOpen(true)}
                  disabled={pending}
                  data-testid="claim-dissolution"
                >
                  Claim {formatUsdc(claimAmount)} {PAYMENT_SYMBOL}
                </Button>
              ) : null}
              {canCancel ? (
                <Button
                  type="button"
                  variant="ghost"
                  className="w-full"
                  onClick={() => setCancelOpen(true)}
                  disabled={pending}
                >
                  Cancel proposal
                </Button>
              ) : null}
              {!complete &&
              !canApprove &&
              !canExecute &&
              !canClaim &&
              !canCancel ? (
                <p className="text-[10px] leading-relaxed text-muted">
                  {asset.status === "Dissolved"
                    ? "No claim is available for this wallet."
                    : "Connect an active owner wallet to act on this proposal."}
                </p>
              ) : null}
            </div>
          </div>
        </div>
      ) : (
        <div className="grid gap-6 py-4 lg:grid-cols-[minmax(0,1fr)_280px]">
          <div>
            <p className="max-w-[600px] text-[12px] leading-relaxed text-ink-2">
              Dissolution ends the arrangement. A member proposes a recipient
              for the program-held title. If more than half of the cap table
              approves, the title leaves the program vault and every active
              owner can claim their share of the maintenance vault.
            </p>
            <dl className="mt-4 grid grid-cols-3 gap-x-5 gap-y-2 border-t border-line pt-3">
              <div>
                <dt className="eyebrow">Threshold</dt>
                <dd className="mt-0.5 font-mono text-[11px]">50% + 1</dd>
              </div>
              <div>
                <dt className="eyebrow">Title</dt>
                <dd className="mt-0.5 text-[11px]">Named recipient</dd>
              </div>
              <div>
                <dt className="eyebrow">Vault</dt>
                <dd className="mt-0.5 text-[11px]">Pro rata</dd>
              </div>
            </dl>
          </div>
          <div className="border border-line bg-paper p-3">
            <p className="eyebrow">Action</p>
            <p className="mt-1.5 text-[12px] font-medium">
              No dissolution proposed.
            </p>
            <p className="mt-1 text-[11px] leading-relaxed text-muted">
              {dissolvable
                ? "An active owner can name a title recipient and open the vote."
                : "Dissolution is available while the tandem is active. Settle the open exit market first."}
            </p>
            {canPropose ? (
              <Button
                type="button"
                variant="danger"
                className="mt-3 w-full"
                onClick={() => setProposeOpen(true)}
                disabled={pending}
                data-testid="propose-dissolution"
              >
                Propose dissolution
              </Button>
            ) : null}
          </div>
        </div>
      )}

      <Dialog
        open={proposeOpen}
        onClose={() => setProposeOpen(false)}
        eyebrow="Dissolution"
        title="Name a title recipient."
        footer={
          <>
            <button
              type="button"
              onClick={() => setProposeOpen(false)}
              className="inline-flex h-9 items-center justify-center rounded-xs border border-line-strong px-3.5 text-[12px] font-medium text-ink transition-colors hover:bg-sand-2 focus-ring"
            >
              Cancel
            </button>
            <Button
              type="button"
              variant="seal"
              onClick={() => void propose()}
              disabled={pending}
            >
              Propose dissolution
            </Button>
          </>
        }
      >
        <p className="text-[12px] leading-relaxed text-ink-2">
          The recipient receives the title NFT if the proposal passes. They do
          not receive the maintenance vault. Each active owner claims their own
          share.
        </p>
        <div className="mt-4">
          <Field
            label="Title recipient"
            htmlFor="dissolution-recipient"
            hint="A Solana wallet address. Defaults to your connected wallet."
            error={recipientError}
          >
            <input
              id="dissolution-recipient"
              className="field-input font-mono text-[11px]"
              value={recipient}
              onChange={(event) => setRecipient(event.target.value)}
              placeholder="Solana address"
              spellCheck={false}
              autoComplete="off"
            />
          </Field>
        </div>
        <dl className="mt-4 border-t border-line">
          <div className="flex items-start justify-between gap-4 border-b border-line py-2">
            <dt className="text-[10px] uppercase tracking-[0.08em] text-muted">
              Your share
            </dt>
            <dd className="font-mono text-[12px]">
              {formatBps(myMember?.data.shareBps ?? 0)}
            </dd>
          </div>
          <div className="flex items-start justify-between gap-4 py-2">
            <dt className="text-[10px] uppercase tracking-[0.08em] text-muted">
              Approval required
            </dt>
            <dd className="font-mono text-[12px]">More than 50.0%</dd>
          </div>
        </dl>
      </Dialog>

      <ConfirmDialog
        open={executeOpen}
        onClose={() => setExecuteOpen(false)}
        eyebrow="Dissolution"
        title="Transfer the title and dissolve?"
        body="This transfers the program-held title NFT to the named recipient and marks the tandem dissolved. It cannot be reversed."
        details={[
          {
            label: "Title recipient",
            value: nameFor(names, dissolution?.data.titleRecipient),
          },
          {
            label: "Approval",
            value: formatBps(approvalWeight),
          },
          {
            label: "Vault snapshot",
            value: `${formatUsdc(vaultAmount)} ${PAYMENT_SYMBOL}`,
          },
        ]}
        confirmLabel="Transfer title"
        variant="seal"
        pending={pending}
        onConfirm={() => void execute()}
      />

      <ConfirmDialog
        open={claimOpen}
        onClose={() => setClaimOpen(false)}
        eyebrow="Dissolution"
        title="Claim your vault share?"
        body="This pays your pro-rata share of the maintenance vault and closes your member record. It cannot be reversed."
        details={[
          {
            label: "Member",
            value: nameFor(names, address),
          },
          {
            label: "Share",
            value: formatBps(claimShare),
          },
          {
            label: "Claim",
            value: `${formatUsdc(claimAmount)} ${PAYMENT_SYMBOL}`,
          },
        ]}
        confirmLabel="Claim proceeds"
        pending={pending}
        onConfirm={() => void claim()}
      />

      <ConfirmDialog
        open={cancelOpen}
        onClose={() => setCancelOpen(false)}
        eyebrow="Dissolution"
        title="Cancel this proposal?"
        body="This closes the proposal account, returns its rent to you, and leaves the cap table unchanged. A new proposal can be opened later."
        confirmLabel="Cancel proposal"
        pending={pending}
        onConfirm={() => void cancel()}
      />
    </section>
  );
}

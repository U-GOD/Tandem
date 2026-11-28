"use client";

import { useState } from "react";
import { isAddress, type Address } from "@solana/kit";
import { useSolana } from "@/app/providers";
import { useTransaction } from "@/app/transaction-provider";
import { useAtaBalance } from "@/lib/hooks/useAtaBalance";
import type { AssetAccount } from "@/lib/solana/accounts";
import type { ExpenseRow, MemberRow } from "@/lib/types";
import {
  buildApproveExpense,
  buildDepositFunds,
  buildProposeExpense,
} from "@/lib/solana/instructions";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { StatusStamp } from "@/components/ui/StatusStamp";
import { Address as AddressLabel } from "@/components/ui/Address";
import {
  formatBps,
  formatDate,
  formatUsdc,
  usdcToBase,
} from "@/lib/format";
import { PAYMENT_SYMBOL } from "@/lib/constants";

export function MaintenanceLedger({
  asset,
  assetAddress,
  vaultAmount,
  expenses,
  myMember,
  names,
}: {
  asset: AssetAccount;
  assetAddress: Address;
  vaultAmount: bigint;
  expenses: ExpenseRow[];
  myMember?: MemberRow;
  names: Record<string, string>;
}) {
  const { address, payerSigner } = useSolana();
  const { run, pending } = useTransaction();
  const balance = useAtaBalance(address);
  const [showDeposit, setShowDeposit] = useState(false);
  const [showPropose, setShowPropose] = useState(false);
  const [depositAmount, setDepositAmount] = useState("50");
  const [proposeAmount, setProposeAmount] = useState("25");
  const [payee, setPayee] = useState("");
  const [category, setCategory] = useState("repair");
  const [receipt, setReceipt] = useState("");
  const [error, setError] = useState<string | null>(null);

  const canAct =
    myMember?.data.status === "Active" && asset.status !== "Dissolved";

  const deposit = async () => {
    if (!address || !myMember) return;
    const amount = usdcToBase(depositAmount);
    if (amount <= 0n) {
      setError("Enter an amount above zero.");
      return;
    }
    if (balance.amount !== null && amount > balance.amount) {
      setError("The wallet does not have that much devUSDC.");
      return;
    }
    setError(null);
    try {
      await run(
        "Deposit maintenance funds",
        await buildDepositFunds({
          owner: address,
          asset: assetAddress,
          member: myMember.address,
          amount,
          payerSigner,
        }),
      );
      setShowDeposit(false);
    } catch {
      // The transaction receipt shows the failure.
    }
  };

  const propose = async () => {
    if (!address || !myMember) return;
    const amount = usdcToBase(proposeAmount);
    if (amount <= 0n) {
      setError("Enter an amount above zero.");
      return;
    }
    if (!isAddress(payee)) {
      setError("Enter a valid Solana payee address.");
      return;
    }
    setError(null);
    try {
      const digest = await crypto.subtle.digest(
        "SHA-256",
        new TextEncoder().encode(
          receipt || `${category}:${proposeAmount}:${payee}`,
        ),
      );
      await run(
        "Propose maintenance expense",
        [
          await buildProposeExpense({
            proposer: address,
            asset: assetAddress,
            assetAccount: asset,
            proposerMember: myMember.address,
            amount,
            payee,
            category,
            receiptHash: Array.from(new Uint8Array(digest)),
          }),
        ],
      );
      setShowPropose(false);
      setPayee("");
      setReceipt("");
    } catch {
      // The transaction receipt shows the failure.
    }
  };

  const approve = async (expense: ExpenseRow) => {
    if (!address || !myMember) return;
    try {
      await run(
        "Approve maintenance expense",
        await buildApproveExpense({
          approver: address,
          asset: assetAddress,
          approverMember: myMember.address,
          expense: expense.address,
          payee: expense.data.payee,
          payerSigner,
        }),
      );
    } catch {
      // The transaction receipt shows the failure.
    }
  };

  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-line pb-2">
        <div>
          <p className="eyebrow">Maintenance</p>
          <h2 className="mt-1 font-display text-[23px] tracking-[-0.03em]">
            Vault and expenses
          </h2>
        </div>
        <div className="flex items-center gap-3">
          <p className="font-mono text-[10px] text-muted">
            {formatUsdc(vaultAmount)} {PAYMENT_SYMBOL}
          </p>
          {canAct ? (
            <>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => {
                  setShowDeposit((current) => !current);
                  setShowPropose(false);
                  setError(null);
                }}
              >
                Deposit
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => {
                  setShowPropose((current) => !current);
                  setShowDeposit(false);
                  setError(null);
                }}
              >
                Propose
              </Button>
            </>
          ) : null}
        </div>
      </div>

      {showDeposit ? (
        <div className="border-b border-line py-4">
          <div className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
            <Field
              label={`Deposit amount (${PAYMENT_SYMBOL})`}
              htmlFor="deposit-amount"
              hint={
                balance.isLoading
                  ? "Reading wallet balance..."
                  : balance.amount !== null
                    ? `Available: ${formatUsdc(balance.amount)} ${PAYMENT_SYMBOL}`
                    : "Deposits are held in the asset vault."
              }
              error={error ?? undefined}
            >
              <input
                id="deposit-amount"
                className="field-input font-mono"
                value={depositAmount}
                onChange={(event) => setDepositAmount(event.target.value)}
                inputMode="decimal"
              />
            </Field>
            <Button
              type="button"
              variant="primary"
              size="md"
              onClick={deposit}
              disabled={pending}
            >
              Deposit funds
            </Button>
          </div>
        </div>
      ) : null}

      {showPropose ? (
        <div className="border-b border-line py-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={`Amount (${PAYMENT_SYMBOL})`} htmlFor="expense-amount">
              <input
                id="expense-amount"
                className="field-input font-mono"
                value={proposeAmount}
                onChange={(event) => setProposeAmount(event.target.value)}
                inputMode="decimal"
              />
            </Field>
            <Field label="Category" htmlFor="expense-category">
              <select
                id="expense-category"
                className="field-input"
                value={category}
                onChange={(event) => setCategory(event.target.value)}
              >
                <option value="repair">Repair</option>
                <option value="insurance">Insurance</option>
                <option value="storage">Storage</option>
                <option value="other">Other</option>
              </select>
            </Field>
            <Field label="Payee address" htmlFor="expense-payee">
              <input
                id="expense-payee"
                className="field-input font-mono text-[11px]"
                value={payee}
                onChange={(event) => setPayee(event.target.value)}
                placeholder="Solana wallet address"
                spellCheck={false}
              />
            </Field>
            <Field
              label="Receipt reference"
              htmlFor="expense-receipt"
              hint="Hashed locally and stored on-chain."
            >
              <input
                id="expense-receipt"
                className="field-input"
                value={receipt}
                onChange={(event) => setReceipt(event.target.value)}
                placeholder="Invoice or repair note"
              />
            </Field>
          </div>
          {error ? (
            <p className="field-error mt-2" role="alert">
              {error}
            </p>
          ) : null}
          <div className="mt-3 flex justify-end">
            <Button
              type="button"
              variant="primary"
              size="md"
              onClick={propose}
              disabled={pending}
            >
              Propose expense
            </Button>
          </div>
        </div>
      ) : null}

      {expenses.length === 0 ? (
        <div className="border-b border-line py-6">
          <p className="text-[12px] text-muted">
            No expenses recorded. The vault is for shared repairs, insurance,
            and storage.
          </p>
        </div>
      ) : (
        <table className="data-table stack-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Entry</th>
              <th>Payee</th>
              <th className="right">Amount</th>
              <th>Approval</th>
              <th>Status</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {expenses.map((expense) => {
              const approved =
                address !== null &&
                expense.data.approvals.includes(address);
              return (
                <tr key={expense.address}>
                  <td data-label="Date" className="text-[11px] text-muted">
                    {formatDate(expense.data.createdAt)}
                  </td>
                  <td data-label="Entry">
                    <p className="text-[12px] font-medium capitalize">
                      {expense.data.category}
                    </p>
                    <p className="font-mono text-[9px] text-muted">
                      {Array.from(expense.data.receiptHash)
                        .slice(0, 4)
                        .map((byte) => byte.toString(16).padStart(2, "0"))
                        .join("")}
                    </p>
                  </td>
                  <td data-label="Payee">
                    <span className="block text-[11px]">
                      {names[expense.data.payee] ??
                        expense.data.payee.slice(0, 4)}
                    </span>
                    <AddressLabel value={expense.data.payee} chars={4} />
                  </td>
                  <td data-label="Amount" className="right font-mono">
                    {formatUsdc(expense.data.amount)}{" "}
                    <span className="text-[9px] text-muted">
                      {PAYMENT_SYMBOL}
                    </span>
                  </td>
                  <td data-label="Approval" className="font-mono text-[11px]">
                    {formatBps(expense.data.approvalWeightBps)}
                    <span className="ml-1 text-[9px] text-muted">
                      / {expense.data.approvals.length} approvals
                    </span>
                  </td>
                  <td data-label="Status">
                    <StatusStamp status={expense.data.status} compact />
                  </td>
                  <td>
                    {expense.data.status === "Pending" &&
                    canAct &&
                    !approved ? (
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => approve(expense)}
                        disabled={pending}
                      >
                        Approve
                      </Button>
                    ) : null}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </section>
  );
}

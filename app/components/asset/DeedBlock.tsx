import type { Address } from "@solana/kit";
import type { AssetAccount } from "@/lib/solana/accounts";
import { Address as AddressLabel } from "@/components/ui/Address";
import { CopyButton } from "@/components/ui/CopyButton";
import { formatDateTime, shortAddress } from "@/lib/format";
import { PROGRAM_ID } from "@/lib/constants";

function Row({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-6 border-b border-line py-2.5 last:border-b-0">
      <dt className="shrink-0 text-[10px] font-medium uppercase tracking-[0.08em] text-muted">
        {label}
      </dt>
      <dd className="min-w-0 text-right">{children}</dd>
    </div>
  );
}

export function DeedBlock({
  asset,
  assetAddress,
}: {
  asset: AssetAccount;
  assetAddress: Address;
}) {
  const documentHash = Array.from(asset.documentHash)
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");

  return (
    <section id="deed">
      <div className="border-b border-line pb-2">
        <p className="eyebrow">Deed</p>
        <h2 className="mt-1 font-display text-[23px] tracking-[-0.03em]">
          Identifiers and records
        </h2>
      </div>
      <dl className="grid gap-x-8 sm:grid-cols-2">
        <div>
          <Row label="Asset PDA">
            <AddressLabel value={assetAddress} chars={5} copy />
          </Row>
          <Row label="Title mint">
            <AddressLabel value={asset.titleMint} chars={5} copy />
          </Row>
          <Row label="Payment mint">
            <AddressLabel value={asset.paymentMint} chars={5} copy />
          </Row>
          <Row label="USDC vault">
            <AddressLabel value={asset.usdcVault} chars={5} copy />
          </Row>
          <Row label="Title vault">
            <AddressLabel value={asset.titleVault} chars={5} copy />
          </Row>
        </div>
        <div>
          <Row label="Authority">
            <AddressLabel value={asset.authority} chars={5} copy />
          </Row>
          <Row label="Program">
            <AddressLabel value={PROGRAM_ID} chars={5} copy />
          </Row>
          <Row label="Registered">
            <span className="font-mono text-[10px] text-ink-2">
              {formatDateTime(asset.createdAt)}
            </span>
          </Row>
          <Row label="Document hash">
            <span className="inline-flex min-w-0 items-center gap-1">
              <span
                className="truncate font-mono text-[10px] text-ink-2"
                title={documentHash}
              >
                {documentHash.slice(0, 18)}...{documentHash.slice(-8)}
              </span>
              <CopyButton value={documentHash} label="Copy document hash" />
            </span>
          </Row>
          <Row label="Registry ID">
            <span className="font-mono text-[10px] text-ink-2">
              {shortAddress(assetAddress, 6)}
            </span>
          </Row>
        </div>
      </dl>
      <p className="mt-3 text-[10px] leading-relaxed text-muted">
        {asset.status === "Dissolved"
          ? "The title NFT has left the program vault. The asset remains on the registry as a closed account, and the maintenance vault is claimable by its active owners."
          : "The title NFT is held in a token account owned by the Asset PDA. The authority can update metadata, but no single owner can move the title or drain the maintenance vault outside the program rules."}
      </p>
    </section>
  );
}

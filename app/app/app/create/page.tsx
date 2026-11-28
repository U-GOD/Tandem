"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { useSolana } from "@/app/providers";
import { useTransaction } from "@/app/transaction-provider";
import { buildCreateAsset } from "@/lib/solana/instructions";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { ConfirmDialog } from "@/components/ui/Dialog";
import { StatusStamp } from "@/components/ui/StatusStamp";
import { OwnershipBar } from "@/components/ui/OwnershipBar";
import { formatUsdc, usdcToBase } from "@/lib/format";
import { PAYMENT_SYMBOL } from "@/lib/constants";

const CATEGORIES = ["camper", "car", "boat", "cabin", "equipment", "other"];

async function hashDocument(text: string): Promise<number[]> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(text),
  );
  return Array.from(new Uint8Array(digest));
}

export default function CreatePage() {
  const router = useRouter();
  const { address } = useSolana();
  const { run, pending } = useTransaction();
  const [name, setName] = useState("");
  const [category, setCategory] = useState("camper");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState(
    "/photo-1523987355523-c7b5b0dd90a7.jpg",
  );
  const [value, setValue] = useState("3000");
  const [documentText, setDocumentText] = useState(
    "Co-ownership agreement and title reference",
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [confirm, setConfirm] = useState(false);
  const [documentHash, setDocumentHash] = useState<number[]>([]);

  const valueBase = usdcToBase(value);
  const pricePerPercent = valueBase / 100n;

  const validate = async () => {
    const next: Record<string, string> = {};
    if (name.trim().length < 2) next.name = "Enter the asset name.";
    if (description.trim().length < 10) {
      next.description = "Add at least a short description.";
    }
    if (valueBase <= 0n) next.value = "Enter a stated value above zero.";
    if (!imageUrl.trim()) next.imageUrl = "Add an image path or URL.";
    setErrors(next);
    if (Object.keys(next).length > 0) return false;
    setDocumentHash(await hashDocument(documentText || name));
    return true;
  };

  const requestRegister = async () => {
    if (await validate()) setConfirm(true);
  };

  const register = async () => {
    if (!address) return;
    try {
      const nonceBytes = crypto.getRandomValues(new Uint8Array(8));
      const nonce = new DataView(nonceBytes.buffer).getBigUint64(0, true);
      const hash = await hashDocument(documentText || name);
      const { instruction, asset } = await buildCreateAsset({
        creator: address,
        nonce,
        name: name.trim(),
        category,
        description: description.trim(),
        imageUrl: imageUrl.trim(),
        documentHash: hash,
        assetValue: valueBase,
      });
      await run("Register tandem", [instruction]);
      setConfirm(false);
      router.push(`/app/asset/${asset}?created=1`);
    } catch {
      // The transaction receipt shows the failure.
    }
  };

  return (
    <div>
      <div className="border-b border-line pb-5">
        <p className="eyebrow">Registry</p>
        <h1 className="mt-1.5 font-display text-[38px] leading-none tracking-[-0.04em]">
          Register an asset
        </h1>
        <p className="mt-2 max-w-[540px] text-[12px] leading-relaxed text-muted">
          The steward registers the asset and starts with the full cap table.
          Co-owners buy shares from the steward until the tandem is activated.
        </p>
      </div>

      <div className="grid gap-8 pt-5 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-8">
          <section>
            <div className="flex items-center justify-between border-b border-line pb-2">
              <p className="eyebrow">01 / Asset</p>
              <span className="font-mono text-[9px] text-muted">
                Required
              </span>
            </div>
            <div className="grid gap-5 pt-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Field
                  label="Name"
                  htmlFor="asset-name"
                  error={errors.name}
                  hint="Use the name the owners actually call it."
                >
                  <input
                    id="asset-name"
                    className="field-input"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="1976 Airstream Trade Wind"
                    maxLength={64}
                    aria-invalid={Boolean(errors.name) || undefined}
                  />
                </Field>
              </div>
              <Field label="Category" htmlFor="asset-category">
                <select
                  id="asset-category"
                  className="field-input"
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                >
                  {CATEGORIES.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </Field>
              <Field
                label={`Stated value (${PAYMENT_SYMBOL})`}
                htmlFor="asset-value"
                error={errors.value}
                hint="The value the group agrees on. It is stored in the asset record."
              >
                <input
                  id="asset-value"
                  className="field-input font-mono"
                  value={value}
                  onChange={(event) => setValue(event.target.value)}
                  inputMode="decimal"
                  aria-invalid={Boolean(errors.value) || undefined}
                />
              </Field>
              <div className="sm:col-span-2">
                <Field
                  label="Description"
                  htmlFor="asset-description"
                  error={errors.description}
                  hint="What it is, where it is kept, and what a co-owner should know."
                >
                  <textarea
                    id="asset-description"
                    className="field-input min-h-[86px] resize-none"
                    value={description}
                    onChange={(event) => setDescription(event.target.value)}
                    placeholder="A shared silver trailer for slow weekends."
                    maxLength={280}
                    aria-invalid={Boolean(errors.description) || undefined}
                  />
                </Field>
                <p className="mt-1 text-right font-mono text-[9px] text-muted">
                  {description.length}/280
                </p>
              </div>
              <div className="sm:col-span-2">
                <Field
                  label="Image path or URL"
                  htmlFor="asset-image"
                  error={errors.imageUrl}
                  hint="A local path or a public image URL."
                >
                  <input
                    id="asset-image"
                    className="field-input font-mono text-[11px]"
                    value={imageUrl}
                    onChange={(event) => setImageUrl(event.target.value)}
                    maxLength={200}
                    aria-invalid={Boolean(errors.imageUrl) || undefined}
                  />
                </Field>
              </div>
            </div>
          </section>

          <section>
            <div className="flex items-center justify-between border-b border-line pb-2">
              <p className="eyebrow">02 / Ownership</p>
              <span className="font-mono text-[9px] text-muted">Fixed rule</span>
            </div>
            <div className="grid gap-5 pt-4 sm:grid-cols-2">
              <div>
                <p className="field-label">Steward starts at</p>
                <p className="font-mono text-[18px]">100.00%</p>
                <p className="field-help">
                  The steward retains at least 10 percent after selling shares.
                </p>
              </div>
              <div>
                <p className="field-label">Price per 1 percent</p>
                <p className="font-mono text-[18px]">
                  {formatUsdc(pricePerPercent)}{" "}
                  <span className="text-[9px] text-muted">{PAYMENT_SYMBOL}</span>
                </p>
                <p className="field-help">
                  Calculated from the stated value. Co-owners pay the steward
                  directly.
                </p>
              </div>
            </div>
          </section>

          <section>
            <div className="flex items-center justify-between border-b border-line pb-2">
              <p className="eyebrow">03 / Records</p>
              <span className="font-mono text-[9px] text-muted">On-chain</span>
            </div>
            <div className="pt-4">
              <Field
                label="Document reference"
                htmlFor="asset-document"
                hint="The text is hashed locally. Only the 32-byte hash is stored on-chain."
              >
                <textarea
                  id="asset-document"
                  className="field-input min-h-[92px] resize-none font-mono text-[11px]"
                  value={documentText}
                  onChange={(event) => setDocumentText(event.target.value)}
                />
              </Field>
            </div>
          </section>

          <div className="flex flex-col gap-3 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="max-w-[360px] text-[10px] leading-relaxed text-muted">
              Registering mints the title NFT into the program vault and creates
              the cap table. No funds are transferred at registration.
            </p>
            <Button
              type="button"
              variant="primary"
              size="lg"
              onClick={requestRegister}
              disabled={!address || pending}
            >
              Register asset <ArrowRight size={13} />
            </Button>
          </div>
          {!address ? (
            <p className="text-[10px] text-muted">
              Connect a wallet or switch to demo identities to sign.
            </p>
          ) : null}
        </div>

        <aside>
          <div className="border border-line bg-paper-2">
            <div className="flex items-center justify-between border-b border-line px-3 py-2">
              <p className="eyebrow">Draft preview</p>
              <StatusStamp status="Draft" compact />
            </div>
            <div className="h-[190px] bg-sand">
              {imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={imageUrl}
                  alt="Asset preview"
                  className="h-full w-full object-cover"
                />
              ) : null}
            </div>
            <div className="p-4">
              <p className="font-mono text-[9px] uppercase tracking-[0.07em] text-muted">
                {category}
              </p>
              <h2 className="mt-1 font-display text-[24px] leading-tight tracking-[-0.03em]">
                {name || "Untitled tandem"}
              </h2>
              <p className="mt-2 line-clamp-3 text-[11px] leading-relaxed text-muted">
                {description || "The asset description appears here."}
              </p>
              <div className="mt-4 border-t border-line pt-3">
                <OwnershipBar
                  members={[
                    {
                      label: "Steward",
                      shareBps: 10_000,
                      color: "#a64b32",
                    },
                  ]}
                  showLegend
                />
              </div>
              <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-line pt-3">
                <div>
                  <dt className="eyebrow">Stated value</dt>
                  <dd className="mt-0.5 font-mono text-[12px]">
                    {formatUsdc(valueBase)}{" "}
                    <span className="text-[9px] text-muted">
                      {PAYMENT_SYMBOL}
                    </span>
                  </dd>
                </div>
                <div>
                  <dt className="eyebrow">Steward</dt>
                  <dd className="mt-0.5 font-mono text-[12px]">
                    {address ? `${address.slice(0, 4)}...${address.slice(-4)}` : "None"}
                  </dd>
                </div>
              </dl>
            </div>
          </div>
          <p className="mt-2 text-[9px] leading-relaxed text-muted">
            This preview is local. Nothing is written until you confirm the
            registration.
          </p>
        </aside>
      </div>

      <ConfirmDialog
        open={confirm}
        onClose={() => setConfirm(false)}
        eyebrow="Register asset"
        title="Create this tandem?"
        body="This mints a title NFT into the program vault and creates the asset, vaults, and steward member. The steward starts with the full cap table."
        details={[
          { label: "Asset", value: name.trim() },
          {
            label: "Stated value",
            value: `${formatUsdc(valueBase)} ${PAYMENT_SYMBOL}`,
          },
          { label: "Steward share", value: "100.00%" },
          {
            label: "Document hash",
            value: documentHash
              .slice(0, 6)
              .map((byte) => byte.toString(16).padStart(2, "0"))
              .join(""),
          },
        ]}
        confirmLabel="Register asset"
        pending={pending}
        onConfirm={register}
      />
    </div>
  );
}

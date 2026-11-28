"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Image as ImageIcon, Loader2 } from "lucide-react";
import { useSolana } from "@/app/providers";
import { buildCreateAsset } from "@/lib/solana/instructions";
import { useTx } from "@/lib/hooks/useTx";
import { TxToast } from "@/components/ui/TxToast";
import { Button, buttonClasses } from "@/components/ui/Button";
import { ShareRing } from "@/components/asset/ShareRing";
import { usdcToBase, formatUsdc } from "@/lib/format";
import { PAYMENT_SYMBOL } from "@/lib/constants";
import { StatusBadge } from "@/components/ui/StatusBadge";

const CATEGORIES = ["camper", "car", "boat", "cabin", "equipment", "other"];

async function sha256Bytes(text: string): Promise<number[]> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(text),
  );
  return Array.from(new Uint8Array(digest));
}

export default function CreatePage() {
  const router = useRouter();
  const { address, demoAvailable, mode } = useSolana();
  const tx = useTx();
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
  const [submitting, setSubmitting] = useState(false);

  const baseValue = useMemo(() => usdcToBase(value || "0"), [value]);
  const canSubmit =
    Boolean(address) &&
    name.trim().length >= 2 &&
    description.trim().length >= 10 &&
    baseValue > 0n &&
    !submitting;

  const submit = async () => {
    if (!address) return;
    setSubmitting(true);
    try {
      const nonceBytes = crypto.getRandomValues(new Uint8Array(8));
      const nonce = new DataView(nonceBytes.buffer).getBigUint64(0, true);
      const documentHash = await sha256Bytes(documentText || name);
      const { instruction, asset } = await buildCreateAsset({
        creator: address,
        nonce,
        name: name.trim(),
        category,
        description: description.trim(),
        imageUrl: imageUrl.trim(),
        documentHash,
        assetValue: baseValue,
      });
      await tx.run([instruction]);
      router.push(`/app/asset/${asset}?created=1`);
    } catch {
      // The TxToast surfaces the error.
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <p className="eyebrow">New tandem</p>
        <h1 className="mt-2 font-display text-[clamp(2.2rem,4vw,3.4rem)] leading-[0.98] tracking-[-0.04em]">
          Start with the asset.
        </h1>
        <p className="mt-2 max-w-[520px] text-[13px] leading-relaxed text-muted">
          You begin with 100% of the cap table. The program mints a title NFT
          into its vault, and you sell shares to co-owners through the app.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-5">
          <section className="rounded-md border border-line bg-paper-2 p-5">
            <div className="flex items-center justify-between">
              <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted">
                01 · The asset
              </p>
              <StatusBadge status="Funding" />
            </div>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <label className="sm:col-span-2">
                <span className="mb-1.5 block text-[12px] font-medium">
                  Name
                </span>
                <input
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="1976 Airstream Trade Wind"
                  className="h-10 w-full rounded-sm border border-line-strong bg-paper px-3 text-[13px] outline-none focus:border-ink"
                  maxLength={64}
                />
              </label>
              <label>
                <span className="mb-1.5 block text-[12px] font-medium">
                  Category
                </span>
                <select
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                  className="h-10 w-full appearance-none rounded-sm border border-line-strong bg-paper px-3 text-[13px] outline-none focus:border-ink"
                >
                  {CATEGORIES.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span className="mb-1.5 block text-[12px] font-medium">
                  Stated value ({PAYMENT_SYMBOL})
                </span>
                <input
                  value={value}
                  onChange={(event) => setValue(event.target.value)}
                  inputMode="decimal"
                  className="h-10 w-full rounded-sm border border-line-strong bg-paper px-3 font-mono text-[13px] outline-none focus:border-ink"
                />
              </label>
              <label className="sm:col-span-2">
                <span className="mb-1.5 block text-[12px] font-medium">
                  Description
                </span>
                <textarea
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  rows={3}
                  placeholder="What is it, where is it kept, and what should a new co-owner know?"
                  className="w-full resize-none rounded-sm border border-line-strong bg-paper px-3 py-2 text-[13px] leading-relaxed outline-none focus:border-ink"
                  maxLength={280}
                />
                <span className="mt-1 block font-mono text-[9px] text-muted">
                  {description.length}/280
                </span>
              </label>
              <label className="sm:col-span-2">
                <span className="mb-1.5 block text-[12px] font-medium">
                  Image path or URL
                </span>
                <div className="flex items-center gap-2">
                  <ImageIcon size={15} className="text-muted" />
                  <input
                    value={imageUrl}
                    onChange={(event) => setImageUrl(event.target.value)}
                    className="h-10 w-full rounded-sm border border-line-strong bg-paper px-3 font-mono text-[11px] outline-none focus:border-ink"
                    maxLength={200}
                  />
                </div>
              </label>
            </div>
          </section>

          <section className="rounded-md border border-line bg-paper-2 p-5">
            <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted">
              02 · The agreement
            </p>
            <label className="mt-5 block">
              <span className="mb-1.5 block text-[12px] font-medium">
                Document reference
              </span>
              <textarea
                value={documentText}
                onChange={(event) => setDocumentText(event.target.value)}
                rows={3}
                className="w-full resize-none rounded-sm border border-line-strong bg-paper px-3 py-2 font-mono text-[11px] leading-relaxed outline-none focus:border-ink"
              />
              <span className="mt-1 block text-[11px] leading-relaxed text-muted">
                The app hashes this text and stores the 32-byte hash on-chain.
                The full document stays off-chain. Use a stable reference, not
                secrets.
              </span>
            </label>
          </section>
        </div>

        <aside className="space-y-4">
          <div className="overflow-hidden rounded-md border border-line bg-paper-2">
            <div className="relative h-[200px] bg-sand">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={imageUrl || "/photo-1523987355523-c7b5b0dd90a7.jpg"}
                alt="Asset preview"
                className="h-full w-full object-cover"
              />
              <div className="absolute left-3 top-3">
                <StatusBadge status="Funding" />
              </div>
            </div>
            <div className="p-5">
              <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted">
                {category}
              </p>
              <h2 className="mt-1 font-display text-[24px] leading-tight tracking-[-0.03em]">
                {name || "Untitled tandem"}
              </h2>
              <p className="mt-2 line-clamp-3 text-[12px] leading-relaxed text-muted">
                {description || "Your description will appear here."}
              </p>
              <div className="mt-5 flex items-center justify-between border-t border-line pt-4">
                <ShareRing
                  members={[
                    {
                      label: "Creator",
                      shareBps: 10_000,
                      color: "#b85438",
                    },
                  ]}
                  size={86}
                  stroke={8}
                  centerValue="100%"
                  centerLabel="creator"
                />
                <div className="text-right">
                  <p className="font-mono text-[9px] uppercase tracking-[0.1em] text-muted">
                    Stated value
                  </p>
                  <p className="mt-0.5 font-mono text-[15px]">
                    {formatUsdc(baseValue)} {PAYMENT_SYMBOL}
                  </p>
                  <p className="mt-3 font-mono text-[9px] uppercase tracking-[0.1em] text-muted">
                    Creator minimum
                  </p>
                  <p className="mt-0.5 font-mono text-[12px]">10.0%</p>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-md border border-line bg-paper p-4">
            <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted">
              What happens next
            </p>
            <ol className="mt-3 space-y-2 text-[12px] leading-relaxed text-ink-2">
              <li>1. The title NFT is minted into the program vault.</li>
              <li>2. You share the asset link with co-owners.</li>
              <li>3. Each co-owner buys a share in devUSDC.</li>
              <li>4. Once two owners are in, you activate the tandem.</li>
            </ol>
          </div>

          <Button
            type="button"
            size="lg"
            className="w-full"
            onClick={submit}
            disabled={!canSubmit}
          >
            {submitting ? (
              <>
                <Loader2 size={15} className="animate-spin" /> Creating…
              </>
            ) : (
              <>
                Create tandem <ArrowRight size={15} />
              </>
            )}
          </Button>
          {!address ? (
            <p className="text-center text-[11px] text-muted">
              Connect a wallet or switch to demo identities to sign.
            </p>
          ) : null}
          {mode === "demo" ? (
            <p className="text-center font-mono text-[9px] uppercase tracking-[0.1em] text-terracotta">
              Signing as demo identity
            </p>
          ) : null}
        </aside>
      </div>

      <TxToast state={tx} onClose={tx.reset} label="Create tandem" />
    </div>
  );
}

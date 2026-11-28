"use client";

import { useEffect, useState } from "react";
import type { Address } from "@solana/kit";
import { findAta } from "@/lib/solana/instructions";
import { useTokenBalance } from "@/lib/hooks/useChain";

export function useAtaBalance(owner: Address | null | undefined) {
  const [ata, setAta] = useState<Address | null>(null);

  useEffect(() => {
    let cancelled = false;
    if (!owner) {
      setAta(null);
      return;
    }
    findAta(owner)
      .then((next) => {
        if (!cancelled) setAta(next);
      })
      .catch(() => {
        if (!cancelled) setAta(null);
      });
    return () => {
      cancelled = true;
    };
  }, [owner]);

  const balance = useTokenBalance(ata);
  return { ata, ...balance };
}

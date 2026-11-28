import type { ReactNode } from "react";
import { SolanaProvider } from "@/app/providers";
import { TransactionProvider } from "@/app/transaction-provider";
import { AppShell } from "@/components/layout/AppShell";

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <SolanaProvider>
      <TransactionProvider>
        <AppShell>{children}</AppShell>
      </TransactionProvider>
    </SolanaProvider>
  );
}

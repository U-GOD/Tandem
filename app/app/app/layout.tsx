import type { ReactNode } from "react";
import { SolanaProvider } from "@/app/providers";
import { AppShell } from "@/components/app/AppShell";

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <SolanaProvider>
      <AppShell>{children}</AppShell>
    </SolanaProvider>
  );
}

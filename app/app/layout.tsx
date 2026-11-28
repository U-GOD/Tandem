import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Tandem — Own things together. Exit without the drama.",
  description:
    "Tandem is the co-ownership protocol for expensive things. Track shares, split costs, and exit through a fair on-chain buyout.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

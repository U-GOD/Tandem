import { AssetPage } from "@/components/app/AssetPage";

export default async function Page({
  params,
}: {
  params: Promise<{ address: string }>;
}) {
  const { address } = await params;
  return <AssetPage assetAddress={address} />;
}

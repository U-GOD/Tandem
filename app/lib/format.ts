export function formatUsdc(
  value: bigint | number | string | null | undefined,
  decimals = 6,
  maximumFractionDigits = 2,
): string {
  if (value === null || value === undefined) return "None";
  const raw =
    typeof value === "bigint"
      ? value
      : BigInt(typeof value === "number" ? Math.trunc(value) : value);
  const base = 10n ** BigInt(decimals);
  const whole = raw / base;
  const fraction = raw % base;
  const fractionNumber = Number(fraction) / Number(base);
  const numeric = Number(whole) + fractionNumber;
  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: Math.min(2, maximumFractionDigits),
    maximumFractionDigits,
  }).format(numeric);
}

export function formatBps(bps: number | null | undefined): string {
  if (bps === null || bps === undefined) return "None";
  return `${(bps / 100).toFixed(1)}%`;
}

export function shortAddress(address: string, chars = 4): string {
  if (address.length <= chars * 2 + 3) return address;
  return `${address.slice(0, chars)}…${address.slice(-chars)}`;
}

export function formatInstruction(value: string | null): string {
  if (!value) return "Program transaction";
  const spaced = value.replace(/([a-z0-9])([A-Z])/g, "$1 $2");
  return spaced.charAt(0).toUpperCase() + spaced.slice(1).toLowerCase();
}

export function formatDate(unixSeconds: number | bigint): string {
  const ms = Number(unixSeconds) * 1000;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(ms));
}

export function formatDateTime(unixSeconds: number | bigint): string {
  const ms = Number(unixSeconds) * 1000;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(ms));
}

export function countdown(targetUnixSeconds: number | bigint): string {
  const now = Math.floor(Date.now() / 1000);
  const target = Number(targetUnixSeconds);
  const diff = Math.max(0, target - now);
  const minutes = Math.floor(diff / 60);
  const seconds = diff % 60;
  if (minutes >= 60) {
    const hours = Math.floor(minutes / 60);
    return `${hours}h ${minutes % 60}m`;
  }
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

export function usdcInput(
  value: bigint | number | string,
  decimals = 6,
): string {
  const raw =
    typeof value === "bigint"
      ? value
      : BigInt(typeof value === "number" ? Math.trunc(value) : value);
  const base = 10n ** BigInt(decimals);
  const whole = raw / base;
  const fraction = raw % base;
  const fractionNumber = Number(fraction) / Number(base);
  return (Number(whole) + fractionNumber).toFixed(2);
}

export function usdcToBase(value: number | string, decimals = 6): bigint {
  const numeric = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(numeric) || numeric < 0) return 0n;
  return BigInt(Math.round(numeric * 10 ** decimals));
}

import {
  getAddressEncoder,
  type Address,
  type ReadonlyUint8Array,
} from "@solana/kit";

const encoder = getAddressEncoder();
const textEncoder = new TextEncoder();

function concat(parts: ReadonlyUint8Array[]): Uint8Array {
  const length = parts.reduce((sum, part) => sum + part.length, 0);
  const result = new Uint8Array(length);
  let offset = 0;
  for (const part of parts) {
    result.set(part, offset);
    offset += part.length;
  }
  return result;
}

export async function commitmentHash(
  amount: bigint,
  salt: Uint8Array,
  bidder: Address,
  buyout: Address,
): Promise<Uint8Array> {
  const amountBytes = new Uint8Array(8);
  new DataView(amountBytes.buffer).setBigUint64(0, amount, true);
  const payload = concat([
    textEncoder.encode("tandem-bid-v1"),
    amountBytes,
    salt,
    encoder.encode(bidder),
    encoder.encode(buyout),
  ]);
  const digest = await crypto.subtle.digest(
    "SHA-256",
    payload as unknown as BufferSource,
  );
  return new Uint8Array(digest);
}

export function randomSalt(): Uint8Array {
  return crypto.getRandomValues(new Uint8Array(32));
}

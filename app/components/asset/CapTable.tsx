import type { Address } from "@solana/kit";
import type { AssetAccount } from "@/lib/solana/accounts";
import type { MemberRow } from "@/lib/types";
import { StatusStamp } from "@/components/ui/StatusStamp";
import { OwnershipBar } from "@/components/ui/OwnershipBar";
import { Address as AddressLabel } from "@/components/ui/Address";
import { formatBps, formatUsdc } from "@/lib/format";
import { PAYMENT_SYMBOL } from "@/lib/constants";

const COLORS = ["#a64b32", "#5d6a50", "#a9854f", "#171614", "#756e63"];

export function CapTable({
  asset,
  members,
  myAddress,
  names,
}: {
  asset: AssetAccount;
  members: MemberRow[];
  myAddress: Address | null;
  names: Record<string, string>;
}) {
  const sorted = [...members].sort((a, b) => {
    if (b.data.shareBps !== a.data.shareBps) {
      return b.data.shareBps - a.data.shareBps;
    }
    return a.data.owner === asset.creator ? -1 : 1;
  });

  const active = sorted.filter(
    (member) => member.data.shareBps > 0 && member.data.status === "Active",
  );
  const holders = sorted.filter((member) => member.data.shareBps > 0);
  const exitingColor = "#c79a8b";

  const slices = holders.map((member, index) => ({
    label:
      member.data.status === "Active"
        ? names[member.data.owner] ?? member.data.owner.slice(0, 4)
        : `${names[member.data.owner] ?? member.data.owner.slice(0, 4)} (exiting)`,
    shareBps: member.data.shareBps,
    color:
      member.data.status === "Active"
        ? COLORS[index % COLORS.length]
        : exitingColor,
  }));

  const roleFor = (member: MemberRow) => {
    if (member.data.status === "Exited") return "Former owner";
    if (member.data.status === "Exiting") return "Exiting";
    if (member.data.owner === asset.creator) return "Steward";
    return "Co-owner";
  };

  return (
    <section>
      <div className="flex items-end justify-between gap-4 border-b border-line pb-2">
        <div>
          <p className="eyebrow">Ownership</p>
          <h2 className="mt-1 font-display text-[23px] tracking-[-0.03em]">
            Cap table
          </h2>
        </div>
        <p className="font-mono text-[10px] text-muted">
          {active.length} active owner{active.length === 1 ? "" : "s"}
        </p>
      </div>

      <div className="py-4">
        <OwnershipBar members={slices} />
      </div>

      <table className="data-table stack-table">
        <thead>
          <tr>
            <th>Member</th>
            <th>Role</th>
            <th className="right">Share</th>
            <th className="right">Capital</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((member) => {
            const colorIndex = holders.findIndex(
              (item) => item.address === member.address,
            );
            return (
              <tr key={member.address}>
                <td data-label="Member">
                  <div className="flex items-center gap-2">
                    <span
                      className="h-1.5 w-1.5 shrink-0 rounded-full"
                      style={{
                        backgroundColor:
                          member.data.status === "Active" && colorIndex >= 0
                            ? COLORS[colorIndex % COLORS.length]
                            : member.data.status === "Exiting"
                              ? exitingColor
                              : "#d5ccbe",
                      }}
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-[12px] font-medium">
                          {names[member.data.owner] ??
                            member.data.owner.slice(0, 4)}
                        </span>
                        {member.data.owner === myAddress ? (
                          <span className="font-mono text-[8px] uppercase tracking-[0.06em] text-muted">
                            you
                          </span>
                        ) : null}
                      </div>
                      <AddressLabel value={member.data.owner} chars={4} />
                    </div>
                  </div>
                </td>
                <td data-label="Role" className="text-[11px] text-ink-2">
                  {roleFor(member)}
                </td>
                <td data-label="Share" className="right font-mono">
                  {formatBps(member.data.shareBps)}
                </td>
                <td data-label="Capital" className="right font-mono">
                  {formatUsdc(member.data.contributed)}{" "}
                  <span className="text-[9px] text-muted">{PAYMENT_SYMBOL}</span>
                </td>
                <td data-label="Status">
                  <StatusStamp status={member.data.status} compact />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="mt-2 text-[9px] leading-relaxed text-muted">
        Capital is the primary share purchase. Maintenance deposits are held
        separately in the asset vault.
      </p>
    </section>
  );
}

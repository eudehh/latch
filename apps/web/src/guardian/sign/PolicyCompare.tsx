import { amount, formatAmount, formatDuration, shortAddress } from "@/domain/amount";
import type { PolicyView } from "@/domain/cosign";
import { useIntegrations } from "@/integrations/providers";

import styles from "./PolicyCompare.module.css";

const MODE = { strict: "Strict", standard: "Standard" } as const;

export function PolicyCompare({ before, after }: { before: PolicyView | null; after: PolicyView }) {
  const { config } = useIntegrations();
  const money = (raw: bigint) => formatAmount(amount(raw, { decimals: config.mintDecimals, symbol: config.mintSymbol }));
  const rows: { label: string; before: string | null; after: string; changed: boolean }[] = [
    { label: "Daily limit", before: before && money(before.dailyLimit), after: money(after.dailyLimit), changed: before?.dailyLimit !== after.dailyLimit },
    {
      label: "Timelock",
      before: before && formatDuration(before.delaySeconds),
      after: formatDuration(after.delaySeconds),
      changed: before?.delaySeconds !== after.delaySeconds,
    },
    { label: "Mode", before: before && MODE[before.mode], after: MODE[after.mode], changed: before?.mode !== after.mode },
    {
      label: "Safe address",
      before: before && shortAddress(before.safeAddress),
      after: shortAddress(after.safeAddress),
      changed: before?.safeAddress !== after.safeAddress,
    },
  ];

  return (
    <table className={styles.table}>
      <caption className="visually-hidden">Policy before and after this change</caption>
      <thead>
        <tr>
          <th scope="col">Setting</th>
          <th scope="col">Now</th>
          <th scope="col">After signing</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.label}>
            <th scope="row">{r.label}</th>
            <td>{r.before ?? "Unknown"}</td>
            <td className={r.changed ? styles.changed : undefined}>
              {r.after}
              {r.changed && <span className="visually-hidden"> (changed)</span>}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

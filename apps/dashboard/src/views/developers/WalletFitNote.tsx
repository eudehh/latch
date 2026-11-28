import { CardHeader } from "@/components/latch/CardHeader";
import { DashboardCard } from "@/components/latch/DashboardCard";

const POINTS = [
  "The wallet keeps its key. Latch never holds, exports or asks for it: the wallet only signs transactions.",
  "The vault program enforces the daily limit, trusted addresses and timelock on-chain, so a stolen key can't skip them.",
  "The guardian and watchtower can only freeze, cancel or rescue to the safe address set at creation. They can never send funds anywhere else.",
];

export function WalletFitNote() {
  return (
    <DashboardCard className="flex flex-col gap-3">
      <CardHeader title="How it fits a wallet" />
      <ul className="flex list-disc flex-col gap-2 pl-5 text-sm text-muted-foreground">
        {POINTS.map((point) => (
          <li key={point}>{point}</li>
        ))}
      </ul>
    </DashboardCard>
  );
}

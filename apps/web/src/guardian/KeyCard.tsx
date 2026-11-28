import { Droplets } from "lucide-react";

import { shortAddress } from "@/domain/amount";
import { Button, CopyButton, Icon, Surface } from "@/ui";

import { getGuardianKey } from "./guardian-key";
import { airdropMessage, useAirdrop, useSolBalance } from "./hooks";
import styles from "./KeyCard.module.css";

const LAMPORTS_PER_SOL = 1_000_000_000;

export function KeyCard() {
  const { keypair, persisted } = getGuardianKey();
  const address = keypair.publicKey.toBase58();
  const balance = useSolBalance(address);
  const airdrop = useAirdrop(address);
  const sol = balance.data === undefined ? null : balance.data / LAMPORTS_PER_SOL;

  return (
    <Surface as="section" aria-labelledby="guardian-key-title" className={styles.card}>
      <div className={styles.head}>
        <h2 id="guardian-key-title" className={styles.title}>
          This device's guardian key
        </h2>
        <span className={styles.badge}>{persisted ? "Devnet demo key, stored in this browser" : "Devnet demo key, lost when this tab closes"}</span>
      </div>
      <div className={styles.address}>
        <code className={styles.code} title={address}>
          {address}
        </code>
        <CopyButton value={address} label="Copy guardian address" />
      </div>
      <p className={styles.hint}>
        Give <strong>{shortAddress(address)}</strong> to the vault owner as their guardian. Anyone who can read this browser's storage can act as this
        guardian, so never use it with real funds.
      </p>
      <div className={styles.footer}>
        <p className={styles.balance}>
          <span className={styles.balanceLabel}>Fee balance</span>
          {sol === null ? "Checking" : `${sol.toLocaleString("en-US", { maximumFractionDigits: 4 })} SOL`}
        </p>
        <Button size="sm" loading={airdrop.isPending} onClick={() => airdrop.mutate()} icon={<Icon as={Droplets} size={15} />}>
          Get devnet SOL
        </Button>
      </div>
      {airdrop.isError && (
        <p role="alert" className={styles.error}>
          {airdropMessage(airdrop.error)}
        </p>
      )}
    </Surface>
  );
}

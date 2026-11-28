import { Link } from "react-router";

import { explorerUrl } from "@/integrations/config";
import { useIntegrations } from "@/integrations/providers";
import { Button, ErrorState, Surface } from "@/ui";

import styles from "./GuardianSignPage.module.css";
import { SummaryItem } from "./SummaryItem";
import { useGuardianSign } from "./use-guardian-sign";

const REFUSALS = {
  empty: "This request contains no instructions.",
  "foreign-program": "This request includes an instruction for a program other than Latch. It was not built by the Latch app, so it will not be signed.",
  "durable-nonce":
    "This request uses a durable nonce, so it would never expire and could be replayed later. Latch refuses it. Ask the owner to start over from the app.",
  undecodable: "This request could not be read as a Latch instruction, so it will not be signed.",
} as const;

export function GuardianSignPage() {
  const { config } = useIntegrations();
  const { tx, result, guardian, fresh, submit } = useGuardianSign();

  if (!tx || !result) {
    return (
      <Surface>
        <ErrorState title="This link does not hold a transaction">
          Ask the owner to open the co-sign step again and share the new link or QR code.
        </ErrorState>
      </Surface>
    );
  }

  if (!result.ok) {
    return (
      <Surface>
        <ErrorState title="Latch will not sign this">{REFUSALS[result.reason]}</ErrorState>
      </Surface>
    );
  }

  const { summary } = result;
  const forMe = summary.signers.includes(guardian);
  const blockedReason = !forMe
    ? "This request does not ask for this browser's guardian key."
    : !summary.ownerSigned
      ? "The owner has not signed this request yet."
      : fresh === false
        ? "This request expired. Ask the owner to start over."
        : undefined;

  if (submit.signature) {
    return (
      <Surface className={styles.done}>
        <h1 className={styles.title}>Signed and submitted</h1>
        <p className={styles.lead}>Both signatures are on chain. The owner's screen will update on its own.</p>
        <p>
          <a href={explorerUrl(config, "tx", submit.signature)} target="_blank" rel="noreferrer">
            View transaction
          </a>
        </p>
        <Link to="/guardian">Back to your vaults</Link>
      </Surface>
    );
  }

  return (
    <div className={styles.page}>
      <div>
        <h1 className={styles.title}>Review before you sign</h1>
        <p className={styles.lead}>
          The owner asks for your signature. Check every line; once you sign and submit, it takes effect immediately. These details are read from the
          transaction itself, not from the owner's screen.
        </p>
      </div>

      <ul className={styles.items}>
        {summary.items.map((item, i) => (
          <SummaryItem key={i} item={item} />
        ))}
      </ul>

      <Surface as="section" aria-label="Sign" className={styles.actions}>
        {!forMe && (
          <p role="alert" className={styles.problem}>
            This request is for a different key. Your guardian key here is <code>{guardian}</code>.
          </p>
        )}
        {fresh === false && (
          <p role="alert" className={styles.problem}>
            This request has expired. Ask the owner to press Start over and share the new link.
          </p>
        )}
        {submit.error && (
          <p role="alert" className={styles.problem}>
            {submit.error}
          </p>
        )}
        <Button variant="primary" size="lg" loading={submit.isPending} disabledReason={blockedReason} onClick={submit.mutate}>
          Sign and submit
        </Button>
        <p className={styles.fine}>Links expire after roughly a minute. If it does, nothing is lost: the owner starts again.</p>
      </Surface>
    </div>
  );
}

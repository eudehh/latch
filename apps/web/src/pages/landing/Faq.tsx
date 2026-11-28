import { Plus } from "lucide-react";

import { LandingSection } from "./LandingSection";
import { SectionHeading } from "./SectionHeading";
import styles from "./Faq.module.css";

const QUESTIONS = [
  {
    question: "Is Latch audited?",
    answer: "No. It is a hackathon prototype running on Solana devnet. Do not use it with real funds.",
  },
  {
    question: "Do I have to change wallets?",
    answer: "No. Connect the Solana wallet you already use. Only the funds you deposit into a vault follow its rules; the rest of your wallet is unchanged.",
  },
  {
    question: "What can someone with my stolen owner key still do?",
    answer: "Send to your trusted destinations up to the daily limit, and request other withdrawals that wait through the timelock. In strict mode those also need your guardian. Freeze before the delay ends and nothing moves.",
  },
  {
    question: "And if my guardian key is stolen?",
    answer: "It cannot start a withdrawal. It can freeze, unfreeze and rescue, and a rescue only ever goes to the safe address you registered when you created the vault.",
  },
  {
    question: "Which tokens are supported?",
    answer: "One SPL token in this prototype (USDC-dev on devnet), using the classic SPL Token program.",
  },
] as const;

export function Faq() {
  return (
    <LandingSection id="faq" titleId="faq-title" tone="tint">
      <div className={styles.layout}>
        <SectionHeading id="faq-title" title={<>Questions,<br /> answered plainly.</>} />
        <div className={styles.list}>
          {QUESTIONS.map(({ question, answer }) => (
            <details key={question} className={styles.item}>
              <summary>{question}<Plus size={18} aria-hidden="true" /></summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </div>
    </LandingSection>
  );
}

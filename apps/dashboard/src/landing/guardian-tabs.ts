import { Check, LockKeyhole, MoveUpRight } from "lucide-react";

export const GUARDIAN_TABS = [
  { id: "approve", title: "Approve", description: "In strict mode, delayed withdrawals wait for your explicit approval. Cancel anything you did not ask for.", icon: Check },
  { id: "freeze", title: "Freeze", description: "One tap stops the vault. Pending requests cannot execute while it is frozen.", icon: LockKeyhole },
  { id: "rescue", title: "Rescue", description: "Move frozen funds to the safe address you registered at creation, and nowhere else.", icon: MoveUpRight },
] as const;

export type GuardianTab = typeof GUARDIAN_TABS[number]["id"];
export const DEFAULT_GUARDIAN_TAB: GuardianTab = "approve";

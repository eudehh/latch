import { Fingerprint, LockKeyhole, ShieldCheck, Snowflake } from "lucide-react";

export const GUARDIAN_FEATURES = [
  {
    id: "approval", title: "Guardian approval", icon: ShieldCheck,
    body: "Approve or cancel delayed withdrawals from your second device. Strict mode requires guardian approval before a delayed withdrawal can execute.",
    href: "#security-model", screenTitle: "Review a request", screenNote: "Strict mode · guardian approval required",
  },
  {
    id: "freeze", title: "One-tap freeze", icon: Snowflake,
    body: "Freeze the vault to stop withdrawals and invalidate pending requests. The native interface is a concept; freezing still requires an authorized, signed transaction.",
    href: "#security-model", screenTitle: "Time to pause", screenNote: "Freeze stops withdrawals and pending requests.",
  },
  {
    id: "rescue", title: "Rescue to safe address", icon: LockKeyhole,
    body: "After freezing, your guardian can move vault funds only to the pre-registered safe address. A guardian cannot rescue to an arbitrary destination.",
    href: "#security-model", screenTitle: "A way back to safety", screenNote: "Rescue is restricted to your registered destination.",
  },
  {
    id: "duress", title: "Duress PIN", icon: Fingerprint,
    body: "Planned concept, not implemented: a second PIN would silently request a freeze and show a normal screen. This prototype provides no duress protection or silent-freeze guarantee.",
    href: "#limits", screenTitle: "Your guardian", screenNote: "Duress PIN is not available in this prototype.",
  },
] as const;

export type GuardianFeature = (typeof GUARDIAN_FEATURES)[number];

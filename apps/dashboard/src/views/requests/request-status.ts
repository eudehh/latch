import type { Tone } from "@/domain/protection";
import type { WithdrawalStatus } from "@/domain/withdrawal";

export const STATUS_LABEL: Record<WithdrawalStatus, string> = {
  pending: "Pending",
  approved: "Approved",
  executable: "Executable",
  stale: "Stale",
  cancelled: "Cancelled",
  executed: "Executed",
};

export const STATUS_TONE: Record<WithdrawalStatus, Tone> = {
  pending: "pending",
  approved: "protected",
  executable: "protected",
  stale: "neutral",
  cancelled: "neutral",
  executed: "neutral",
};

import { BadgeCheckIcon, CoinsIcon, LifeBuoyIcon, RadarIcon, ShieldUserIcon, UserRoundIcon, VaultIcon, WalletIcon, type LucideIcon } from "lucide-react";

export type AddressKind = "wallet" | "owner" | "guardian" | "watchtower" | "vault" | "safe" | "trusted" | "mint";

export const ADDRESS_ICONS: Record<AddressKind, LucideIcon> = {
  wallet: WalletIcon,
  owner: UserRoundIcon,
  guardian: ShieldUserIcon,
  watchtower: RadarIcon,
  vault: VaultIcon,
  safe: LifeBuoyIcon,
  trusted: BadgeCheckIcon,
  mint: CoinsIcon,
};

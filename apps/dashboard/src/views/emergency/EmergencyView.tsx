"use client";

import { SubjectVaultView } from "@/views/shared/SubjectVaultView";

import { EmergencyPanel } from "./EmergencyPanel";

export function EmergencyView() {
  return <SubjectVaultView>{(vault, access) => <EmergencyPanel vault={vault} access={access} />}</SubjectVaultView>;
}

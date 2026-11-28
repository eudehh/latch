"use client";

import { SubjectVaultView } from "@/views/shared/SubjectVaultView";

import { RequestsPanel } from "./RequestsPanel";

export function RequestsView() {
  return <SubjectVaultView>{(vault, access) => <RequestsPanel vault={vault} access={access} />}</SubjectVaultView>;
}

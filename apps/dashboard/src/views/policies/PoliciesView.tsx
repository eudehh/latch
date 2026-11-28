"use client";

import { SubjectVaultView } from "@/views/shared/SubjectVaultView";

import { PoliciesPanel } from "./PoliciesPanel";

export function PoliciesView() {
  return <SubjectVaultView>{(vault, access) => <PoliciesPanel vault={vault} access={access} />}</SubjectVaultView>;
}

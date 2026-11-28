"use client";

import { SubjectVaultView } from "@/views/shared/SubjectVaultView";

import { ActivityPanel } from "./ActivityPanel";

export function ActivityView() {
  return <SubjectVaultView>{(vault) => <ActivityPanel vault={vault} />}</SubjectVaultView>;
}

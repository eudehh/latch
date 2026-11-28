"use client";

import { useState } from "react";

import { CardHeader } from "@/components/latch/CardHeader";
import { DashboardCard } from "@/components/latch/DashboardCard";
import { ChoiceGroup, type Choice } from "@/views/create-vault/ChoiceGroup";

import { CodeBlock } from "./CodeBlock";
import type { SnippetId } from "./snippets";

const TABS: readonly Choice<SnippetId>[] = [
  { value: "sdk", label: "SDK" },
  { value: "stolen-key", label: "Stolen key" },
  { value: "watchtower", label: "Watchtower" },
];

export function ExampleCard({ snippets }: { snippets: Record<SnippetId, string> }) {
  const [tab, setTab] = useState<SnippetId>("sdk");
  const label = TABS.find((t) => t.value === tab)?.label ?? "";
  return (
    <DashboardCard className="flex flex-col gap-4">
      <CardHeader title="Example" />
      <ChoiceGroup label="Example" choices={TABS} value={tab} onChange={setTab} />
      <CodeBlock code={snippets[tab]} label={`${label} example`} />
    </DashboardCard>
  );
}

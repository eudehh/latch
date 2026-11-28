import type { Address } from "@/contracts/models";

import { createStore, useStore } from "./store";

// ---------- wallet labels (local only; addresses are public, labels are the user's own notes) ----------

export const labelsStore = createStore<Record<Address, string>>({}, "veto.labels.v1");

export function useLabel(address: Address | null | undefined): string | null {
  const labels = useStore(labelsStore);
  return address ? (labels[address] ?? null) : null;
}

export function setLabel(address: Address, label: string): void {
  labelsStore.set((prev) => {
    const next = { ...prev };
    const trimmed = label.trim().slice(0, 40);
    if (trimmed) next[address] = trimmed;
    else delete next[address];
    return next;
  });
}

// ---------- transaction feedback ----------

export type TxPhase = "signing" | "confirming" | "confirmed" | "failed";

export interface TxToast {
  id: number;
  title: string;
  phase: TxPhase;
  message?: string;
  signature?: string;
}

export const toastStore = createStore<TxToast[]>([]);
let nextId = 1;

export function pushToast(t: Omit<TxToast, "id">): number {
  const id = nextId++;
  toastStore.set((prev) => [...prev.slice(-3), { ...t, id }]);
  return id;
}

export function updateToast(id: number, patch: Partial<TxToast>): void {
  toastStore.set((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));
}

export function dismissToast(id: number): void {
  toastStore.set((prev) => prev.filter((t) => t.id !== id));
}

export const useToasts = () => useStore(toastStore);

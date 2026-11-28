"use client";

import type { ReactNode } from "react";

import { ActionButton } from "@/components/latch/ActionButton";
import { Modal } from "@/components/latch/Modal";
import { Button } from "@/components/ui/button";

export interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  tone?: "primary" | "danger";
  busy?: boolean;
  children?: ReactNode;
  onConfirm: () => void;
  onClose: () => void;
}

export function ConfirmDialog({ open, title, description, confirmLabel, tone = "primary", busy, children, onConfirm, onClose }: ConfirmDialogProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      description={description}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Not now
          </Button>
          <ActionButton variant={tone === "danger" ? "destructive" : "default"} loading={busy} onClick={onConfirm}>
            {confirmLabel}
          </ActionButton>
        </>
      }
    >
      {children}
    </Modal>
  );
}

"use client";

import type { ReactNode } from "react";

import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children?: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
}

/** Reserved for tasks that need protected focus (signing, emergencies), not routine content. */
export function Modal({ open, onClose, title, description, children, footer, wide }: ModalProps) {
  return (
    <Dialog open={open} onOpenChange={(next) => (next ? undefined : onClose())}>
      <DialogContent
        data-latch-modal
        className={cn("flex max-h-[calc(100dvh-1rem)] w-[calc(100%-1rem)] flex-col gap-0 overflow-hidden p-0 max-sm:top-auto max-sm:bottom-0 max-sm:translate-y-0 max-sm:rounded-b-none sm:max-h-[calc(100dvh-2rem)]", wide ? "sm:max-w-xl" : "sm:max-w-md")}
      >
        <DialogHeader className="shrink-0 border-b border-border px-5 pt-5 pr-16 pb-4 text-left">
          <DialogTitle className="text-lg">{title}</DialogTitle>
          {description ? <DialogDescription>{description}</DialogDescription> : <DialogDescription className="sr-only">{title}</DialogDescription>}
        </DialogHeader>
        <div className="flex min-h-0 flex-col gap-4 overflow-y-auto overscroll-contain px-5 pt-4 pb-[max(--spacing(5),env(safe-area-inset-bottom))] [&>*]:shrink-0">
          {children}
        </div>
        {footer ? <DialogFooter className="sticky bottom-0 m-0 shrink-0 bg-popover px-5 pt-4 pb-[max(--spacing(4),env(safe-area-inset-bottom))]">{footer}</DialogFooter> : null}
      </DialogContent>
    </Dialog>
  );
}

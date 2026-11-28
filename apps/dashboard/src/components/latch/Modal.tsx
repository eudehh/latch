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
      <DialogContent className={cn("max-h-[calc(100svh-2rem)] overflow-y-auto p-5", wide ? "sm:max-w-xl" : "sm:max-w-md")}>
        <DialogHeader>
          <DialogTitle className="text-lg">{title}</DialogTitle>
          {description ? <DialogDescription>{description}</DialogDescription> : <DialogDescription className="sr-only">{title}</DialogDescription>}
        </DialogHeader>
        {children}
        {footer ? <DialogFooter className="-mx-5 -mb-5">{footer}</DialogFooter> : null}
      </DialogContent>
    </Dialog>
  );
}

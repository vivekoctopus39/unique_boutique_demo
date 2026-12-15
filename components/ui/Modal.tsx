"use client";

import { X } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  /** `drawer` slides in from the right on desktop and up from the bottom on mobile. */
  variant?: "modal" | "drawer";
  className?: string;
  footer?: ReactNode;
}

export default function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  variant = "modal",
  className,
  footer,
}: ModalProps) {
  if (!open) return null;

  const isDrawer = variant === "drawer";

  return (
    <div
      className="fixed inset-0 z-100 flex"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <button
        type="button"
        aria-label="Close"
        onClick={onClose}
        className="animate-fade-in absolute inset-0 cursor-default bg-brand-dark/55 backdrop-blur-[2px]"
      />

      <div
        className={cn(
          "relative z-10 flex w-full flex-col bg-white shadow-2xl",
          isDrawer
            ? "animate-slide-in-right ml-auto h-full max-w-md"
            : "animate-scale-in m-auto max-h-[92svh] max-w-lg rounded-2xl",
          className,
        )}
      >
        <header className="flex items-start justify-between gap-4 border-b border-line px-5 py-4 sm:px-6 sm:py-5">
          <div className="min-w-0">
            <h2 className="text-lg font-semibold text-ink sm:text-xl">{title}</h2>
            {subtitle ? (
              <p className="mt-1 text-xs text-ink-muted sm:text-sm">{subtitle}</p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="-mr-1 grid h-9 w-9 shrink-0 place-items-center rounded-full text-ink-muted transition-colors hover:bg-cream hover:text-brand-pink"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6">
          {children}
        </div>

        {footer ? (
          <footer className="border-t border-line bg-cream px-5 py-4 sm:px-6">
            {footer}
          </footer>
        ) : null}
      </div>
    </div>
  );
}

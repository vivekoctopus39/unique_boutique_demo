"use client";

import { useEffect } from "react";
import Image from "next/image";
import { Ruler } from "lucide-react";
import Modal from "./Modal";

/**
 * The boutique's size chart (public/size-guide.png), opened from "Size Guide" under
 * Select size in the product pop-up. Not shown for sarees.
 */
export default function SizeGuideModal({
  onClose,
  onTailorFit,
}: {
  onClose: () => void;
  /** Present when the product offers Custom Tailor-Fit: picks it in the size list. */
  onTailorFit?: () => void;
}) {
  // Escape closes this pop-up only. The shop's own Escape handler (ShopContext) doesn't know
  // about it, and when it sits over the product pop-up Escape must close just the chart first.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.stopPropagation();
      onClose();
    };
    window.addEventListener("keydown", onKey, true); // capture: runs before the other handlers
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onClose]);

  return (
    <Modal open onClose={onClose} title="Size Guide" className="sm:max-w-4xl">
      <a href="/size-guide.png" target="_blank" rel="noopener noreferrer" className="block" title="Open full size">
        <Image
          src="/size-guide.png"
          alt="Unique Boutique size guide for choli and lehenga, garment measurements in inches. Sizes XXS to 6XL: padded chest 31 to 51, non-padded chest 32 to 52, shoulder 12.5 to 17.5, waist 26 to 46, hip 36 to 56. A non-padded chest of 36 inches is size M; allow 1 to 2 inches extra for comfort."
          width={1536}
          height={1024}
          sizes="(max-width: 896px) 100vw, 896px"
          className="h-auto w-full rounded-lg"
          loading="eager"
        />
      </a>
      <p className="mt-2 text-center text-xs text-ink-subtle">Tap the chart to open it full size.</p>

      {onTailorFit ? (
        <div className="mt-4 flex flex-col items-center gap-2 border-t border-line pt-4 text-center sm:flex-row sm:justify-between sm:text-left">
          <p className="text-sm text-ink-muted">Between sizes, or need a perfect fit? Share your measurements instead.</p>
          <button
            type="button"
            onClick={onTailorFit}
            className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-brand-pink px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-pink-dark"
          >
            <Ruler className="h-4 w-4" aria-hidden="true" />
            Choose Custom Tailor-Fit
          </button>
        </div>
      ) : null}
    </Modal>
  );
}

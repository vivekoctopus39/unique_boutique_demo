"use client";

import { useCallback, useEffect, useState } from "react";
import { Ruler } from "lucide-react";
import SmartImage from "./SmartImage";
import { useShop } from "@/context/ShopContext";
import { cn, formatINR } from "@/lib/utils";
import { MEASUREMENTS, STATUS_TEXT, UNIT_LABEL, type TailorFitRequest } from "@/lib/tailor-fit";
import type { Product } from "@/types";

const TONE: Record<string, string> = {
  amber: "bg-amber-50 text-amber-800",
  blue: "bg-sky-50 text-sky-800",
  green: "bg-emerald-50 text-emerald-800",
  red: "bg-red-50 text-red-700",
  grey: "bg-cream text-ink-muted",
};

/**
 * "Your tailor-fit requests" for the logged-in customer: status, the boutique's note,
 * and the next step — correct and resend, or (once approved) put it in the bag and pay.
 */
export default function TailorFitRequests() {
  const { customer, openTailorFitForm, addTailorFitToCart, tailorFitForm } = useShop();
  const [data, setData] = useState<{ requests: TailorFitRequest[]; products: Product[] } | null>(null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [open, setOpen] = useState<string | null>(null);

  const load = useCallback(() => {
    fetch("/api/tailor-fit", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { requests: [], products: [] }))
      .then((d) => setData({ requests: d.requests ?? [], products: d.products ?? [] }))
      .catch(() => setData({ requests: [], products: [] }));
  }, []);

  // Load on login, and again whenever the request form closes (a request may have been sent or corrected).
  const formOpen = tailorFitForm !== null;
  useEffect(() => {
    if (customer && !formOpen) load();
  }, [customer, formOpen, load]);

  if (!customer || !data || data.requests.length === 0) return null;

  const cancel = async (r: TailorFitRequest) => {
    if (!window.confirm(`Cancel tailor-fit request ${r.reference}?`)) return;
    setBusy(r.reference);
    setError("");
    try {
      const res = await fetch(`/api/tailor-fit/${r.reference}`, { method: "DELETE" });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) setError(typeof body.error === "string" ? body.error : "Could not cancel.");
      load();
    } finally {
      setBusy("");
    }
  };

  return (
    <section id="tailor-fit" className="scroll-mt-32 rounded-2xl border border-line p-5 sm:p-7" aria-label="Your tailor-fit requests">
      <h2 className="flex items-center gap-2 text-sm font-semibold tracking-wide text-ink uppercase">
        <Ruler className="h-4 w-4 text-brand-pink" aria-hidden="true" />
        Your tailor-fit requests
      </h2>
      {error ? <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null}

      <ul className="mt-4 space-y-3">
        {data.requests.map((r) => {
          const status = STATUS_TEXT[r.status];
          const product = data.products.find((p) => p.id === r.productId);
          const expanded = open === r.reference;
          return (
            <li key={r.reference} className="rounded-xl border border-line p-3 sm:p-4">
              <div className="flex gap-3">
                <span className="relative h-20 w-16 shrink-0 overflow-hidden rounded-lg bg-cream">
                  {r.productImage ? <SmartImage src={r.productImage} alt={r.productTitle} sizes="64px" /> : null}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-ink">{r.reference}</span>
                    <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-semibold", TONE[status.tone])}>{status.label}</span>
                  </div>
                  <p className="mt-1 truncate text-sm font-semibold text-ink">{r.productTitle}</p>
                  <p className="text-xs text-ink-muted">
                    Sent {r.createdOn}
                    {r.approvedPrice !== null && (r.status === "approved" || r.status === "ordered")
                      ? ` · Approved price ${formatINR(r.approvedPrice)}`
                      : ""}
                    {r.orderReference ? ` · Order ${r.orderReference}` : ""}
                  </p>
                </div>
              </div>

              {r.adminNote && r.status !== "pending" ? (
                <p className="mt-3 rounded-lg bg-cream px-3 py-2 text-sm text-ink">
                  <strong>From the boutique:</strong> {r.adminNote}
                </p>
              ) : null}

              <div className="mt-3 flex flex-wrap items-center gap-2">
                {r.status === "approved" ? (
                  product ? (
                    <button
                      type="button"
                      onClick={() => addTailorFitToCart(product, r)}
                      className="rounded-lg bg-brand-pink px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-brand-pink-dark"
                    >
                      Add to bag &amp; checkout · {formatINR(r.approvedPrice ?? r.basePrice)}
                    </button>
                  ) : (
                    <span className="text-xs text-ink-muted">This product is unavailable right now — please contact us.</span>
                  )
                ) : null}
                {r.status === "changes_requested" || r.status === "pending" ? (
                  <button
                    type="button"
                    onClick={() =>
                      openTailorFitForm(
                        { id: r.productId ?? "", title: r.productTitle, image: r.productImage, price: r.basePrice },
                        r,
                      )
                    }
                    className={cn(
                      "rounded-lg px-4 py-2 text-sm font-semibold transition-colors",
                      r.status === "changes_requested"
                        ? "bg-brand-pink text-white hover:bg-brand-pink-dark"
                        : "border border-line text-ink hover:border-brand-pink hover:text-brand-pink",
                    )}
                  >
                    {r.status === "changes_requested" ? "Correct & resend" : "Edit"}
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => setOpen(expanded ? null : r.reference)}
                  aria-expanded={expanded}
                  className="rounded-lg px-3 py-2 text-xs font-semibold text-ink-muted hover:text-brand-pink"
                >
                  {expanded ? "Hide details" : "View measurements"}
                </button>
                {["pending", "changes_requested", "approved"].includes(r.status) ? (
                  <button
                    type="button"
                    disabled={busy === r.reference}
                    onClick={() => cancel(r)}
                    className="ml-auto rounded-lg px-3 py-2 text-xs font-semibold text-ink-subtle hover:text-red-700"
                  >
                    Cancel request
                  </button>
                ) : null}
              </div>

              {expanded ? (
                <div className="mt-3 grid gap-3 border-t border-line pt-3 text-sm sm:grid-cols-2">
                  <dl className="grid grid-cols-2 gap-x-3 gap-y-1">
                    {MEASUREMENTS.filter((m) => r.measurements[m.key] !== undefined).map((m) => (
                      <div key={m.key} className="contents">
                        <dt className="text-ink-muted">{m.label}</dt>
                        <dd className="font-medium text-ink">{r.measurements[m.key]} {UNIT_LABEL[r.unit]}</dd>
                      </div>
                    ))}
                  </dl>
                  <div className="text-ink-muted">
                    {r.instructions ? <p className="whitespace-pre-line text-ink">{r.instructions}</p> : null}
                    <p className="mt-2">
                      {r.delivery.name} · {r.delivery.phone}
                      <br />
                      {[r.delivery.line1, r.delivery.line2, r.delivery.landmark && `Landmark: ${r.delivery.landmark}`, `${r.delivery.city}, ${r.delivery.state} ${r.delivery.postalCode}`]
                        .filter(Boolean)
                        .join(", ")}
                    </p>
                  </div>
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

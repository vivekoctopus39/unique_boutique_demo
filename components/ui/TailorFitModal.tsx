"use client";

import { useState } from "react";
import Link from "next/link";
import { CircleCheck, Ruler } from "lucide-react";
import Modal from "./Modal";
import SmartImage from "./SmartImage";
import { useShop } from "@/context/ShopContext";
import { cn, formatINR } from "@/lib/utils";
import {
  MEASUREMENTS,
  UNIT_LABEL,
  parseMeasurements,
  rangeFor,
  type MeasurementUnit,
} from "@/lib/tailor-fit";

const fieldClass =
  "w-full rounded-lg border border-line bg-white px-3 py-2.5 text-sm text-ink placeholder:text-ink-subtle focus:border-brand-pink focus:outline-none";

/**
 * Custom Tailor-Fit request: measurements + instructions + contact & delivery.
 * Sending it creates a request for the boutique to review — no order, no payment.
 * Also used to correct a request the boutique sent back ("Changes needed").
 */
export default function TailorFitModal() {
  const { tailorFitForm, closeTailorFitForm, customer } = useShop();
  const [sentRef, setSentRef] = useState<string | null>(null);
  const [lastKey, setLastKey] = useState<string | null>(null);
  const [unit, setUnit] = useState<MeasurementUnit>("in");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  /* A newly opened form starts fresh (or from the request being corrected). */
  const key = tailorFitForm ? `${tailorFitForm.product.id}:${tailorFitForm.existing?.reference ?? "new"}` : null;
  if (key !== lastKey) {
    setLastKey(key);
    setSentRef(null);
    setError("");
    setUnit(tailorFitForm?.existing?.unit ?? "in");
  }

  if (!tailorFitForm) return null;
  const { product, existing } = tailorFitForm;
  const d = existing?.delivery;

  const close = () => {
    closeTailorFitForm();
    setSentRef(null);
  };

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const field = (name: string) => String(form.get(name) ?? "");
    const measurements = Object.fromEntries(MEASUREMENTS.map((m) => [m.key, field(`m_${m.key}`)]));

    // Same rules as the server, so mistakes show before sending.
    const checked = parseMeasurements(measurements, unit);
    if (!checked.ok) {
      setError(checked.error);
      return;
    }

    setSending(true);
    setError("");
    try {
      const response = await fetch(existing ? `/api/tailor-fit/${existing.reference}` : "/api/tailor-fit", {
        method: existing ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: product.id,
          unit,
          measurements,
          instructions: field("instructions"),
          delivery: {
            name: field("name"),
            phone: field("phone"),
            email: field("email"),
            line1: field("line1"),
            line2: field("line2"),
            landmark: field("landmark"),
            city: field("city"),
            state: field("state"),
            postalCode: field("postalCode"),
          },
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(typeof data.error === "string" ? data.error : "Could not send your request. Please try again.");
        return;
      }
      setSentRef(existing?.reference ?? data.request?.reference ?? "");
    } catch {
      setError("Unable to connect. Please try again.");
    } finally {
      setSending(false);
    }
  };

  return (
    <Modal
      open
      onClose={close}
      title={sentRef ? "Request sent" : existing ? "Update your tailor-fit request" : "Custom Tailor-Fit request"}
      className="sm:max-w-2xl"
    >
      {sentRef ? (
        <div className="flex flex-col items-center gap-4 py-8 text-center">
          <div className="grid h-16 w-16 place-items-center rounded-full bg-brand-pink-soft">
            <CircleCheck className="h-8 w-8 text-brand-pink" aria-hidden="true" />
          </div>
          <div>
            <p className="font-display text-lg font-semibold text-ink">We've received your measurements</p>
            <p className="mx-auto mt-1 max-w-md text-sm text-ink-muted">
              Our tailors will review them and confirm the final price. Nothing is charged yet — once it's approved,
              you can place the order from <strong>Track Order → Your tailor-fit requests</strong>.
            </p>
          </div>
          <div className="w-full max-w-sm rounded-xl bg-cream p-4">
            <p className="text-xs text-ink-subtle">Your request number</p>
            <p className="mt-1 font-mono text-xl font-bold tracking-wider text-ink select-all">{sentRef}</p>
          </div>
          <Link
            href="/track-order#tailor-fit"
            onClick={close}
            className="rounded-lg bg-brand-pink px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-pink-dark"
          >
            See my requests
          </Link>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-5" noValidate>
          {/* Product */}
          <div className="flex items-center gap-3 rounded-xl bg-cream p-3">
            <span className="relative h-16 w-12 shrink-0 overflow-hidden rounded-lg bg-white">
              <SmartImage src={product.image} alt={product.title} sizes="48px" />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold text-ink">{product.title}</span>
              <span className="block text-xs text-ink-muted">
                From {formatINR(product.price)} · final price confirmed after review
              </span>
            </span>
          </div>

          {existing?.status === "changes_requested" && existing.adminNote ? (
            <p className="rounded-lg border border-brand-pink/30 bg-brand-pink-soft/40 px-3 py-2 text-sm text-ink">
              <strong>What we need you to change:</strong> {existing.adminNote}
            </p>
          ) : null}

          {/* Measurements */}
          <fieldset>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <legend className="flex items-center gap-2 text-sm font-semibold tracking-wide text-ink uppercase">
                <Ruler className="h-4 w-4 text-brand-pink" aria-hidden="true" />
                Your measurements
              </legend>
              <div className="flex rounded-full border border-line p-0.5 text-xs font-semibold" role="radiogroup" aria-label="Unit">
                {(["in", "cm"] as const).map((u) => (
                  <button
                    key={u}
                    type="button"
                    role="radio"
                    aria-checked={unit === u}
                    onClick={() => setUnit(u)}
                    className={cn("rounded-full px-3 py-1 transition-colors", unit === u ? "bg-brand-pink text-white" : "text-ink-muted")}
                  >
                    {UNIT_LABEL[u]}
                  </button>
                ))}
              </div>
            </div>
            <p className="mt-1 text-xs text-ink-subtle">
              Measure over light clothing with a soft tape. Fields marked * are required.
            </p>
            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {MEASUREMENTS.map((m) => {
                const [min, max] = rangeFor(m.key, unit);
                return (
                  <label key={m.key} className="block">
                    <span className="text-xs font-medium text-ink">
                      {m.label}{m.required ? " *" : ""}
                    </span>
                    <input
                      name={`m_${m.key}`}
                      type="number"
                      inputMode="decimal"
                      step="0.1"
                      min={min}
                      max={max}
                      required={m.required}
                      defaultValue={existing?.measurements[m.key] ?? ""}
                      placeholder={unit === "in" ? "in" : "cm"}
                      title={m.hint}
                      className={cn(fieldClass, "mt-1")}
                    />
                  </label>
                );
              })}
            </div>
          </fieldset>

          <label className="block">
            <span className="text-sm font-semibold tracking-wide text-ink uppercase">Tailoring instructions</span>
            <textarea
              name="instructions"
              rows={3}
              maxLength={1000}
              defaultValue={existing?.instructions ?? ""}
              placeholder="e.g. Deeper back neck, elbow-length sleeves, add can-can to the lehenga, blouse with padding…"
              className={cn(fieldClass, "mt-2")}
            />
          </label>

          {/* Contact & delivery */}
          <fieldset className="space-y-3">
            <legend className="text-sm font-semibold tracking-wide text-ink uppercase">Contact &amp; delivery</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              <input name="name" required defaultValue={d?.name ?? customer?.name ?? ""} placeholder="Full name *" aria-label="Full name" className={fieldClass} />
              <input name="phone" required type="tel" inputMode="tel" defaultValue={d?.phone ?? customer?.phone ?? ""} placeholder="Mobile number *" aria-label="Mobile number" className={fieldClass} />
            </div>
            <input name="email" required type="email" defaultValue={d?.email ?? customer?.email ?? ""} placeholder="Email address *" aria-label="Email address" className={fieldClass} />
            <input name="line1" required defaultValue={d?.line1 ?? ""} placeholder="House / flat no., building, street *" aria-label="Address line 1" className={fieldClass} />
            <input name="line2" defaultValue={d?.line2 ?? ""} placeholder="Area / locality" aria-label="Address line 2" className={fieldClass} />
            <input name="landmark" defaultValue={d?.landmark ?? ""} placeholder="Landmark (optional)" aria-label="Landmark" className={fieldClass} />
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <input name="city" required defaultValue={d?.city ?? ""} placeholder="City *" aria-label="City" className={fieldClass} />
              <input name="state" required defaultValue={d?.state ?? ""} placeholder="State *" aria-label="State" className={fieldClass} />
              <input name="postalCode" required inputMode="numeric" maxLength={6} defaultValue={d?.postalCode ?? ""} placeholder="PIN code *" aria-label="PIN code" className={cn(fieldClass, "col-span-2 sm:col-span-1")} />
            </div>
          </fieldset>

          {error ? (
            <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
          ) : null}

          <div className="space-y-2 border-t border-line pt-4">
            <button
              type="submit"
              disabled={sending}
              className="w-full rounded-lg bg-brand-pink px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-pink-dark disabled:opacity-60"
            >
              {sending ? "Sending…" : existing ? "Send updated request" : "Send request for review"}
            </button>
            <p className="text-center text-xs text-ink-subtle">
              No payment now. We'll review your measurements and confirm the price; you pay only after approval.
            </p>
          </div>
        </form>
      )}
    </Modal>
  );
}

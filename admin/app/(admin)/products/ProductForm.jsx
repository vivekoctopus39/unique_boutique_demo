"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ExternalLink, Plus, Trash2 } from "lucide-react";
import { api } from "../../../src/api.js";
import { useAuth } from "../../../src/auth.jsx";
import { Card, ConfirmDialog, useToast } from "../../../src/components/ui.jsx";
import ImageUpload from "../../../src/components/ImageUpload.jsx";
import VideoUpload from "../../../src/components/VideoUpload.jsx";

const SIZE_PRESETS = {
  "Free Size": [{ label: "Free Size", stockQty: 10 }],
  "S – XL": ["S", "M", "L", "XL"].map((label) => ({ label, stockQty: 5 })),
  "XS – XXL": ["XS", "S", "M", "L", "XL", "XXL"].map((label) => ({ label, stockQty: 5 })),
  // Made to order: no stock limit. Custom fits use the Custom Tailor-Fit request instead.
  "S – XXL, made to order": ["S", "M", "L", "XL", "XXL"].map((label) => ({ label, stockQty: "" })),
};

const EMPTY = {
  title: "",
  category: "saree",
  subcategory: "",
  premiumLine: "",
  price: "",
  mrp: "",
  imageUrl: "",
  hoverImageUrl: "",
  hoverVideoUrl: "",
  fabric: "",
  color: "",
  work: "",
  badge: "",
  isNewArrival: true,
  isExclusive: false,
  onSale: false,
  saleEndsAt: "",
  preBooking: null,
  isPublished: true,
  rating: 0,
  reviewCount: 0,
  showRating: true,
  sizes: [{ label: "Free Size", stockQty: 10, price: "" }],
};

function toLocalInput(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function ProductForm({ id }) {
  const isNew = !id;
  const router = useRouter();
  const toast = useToast();
  const { storeUrl } = useAuth();
  const [meta, setMeta] = useState(null);
  const [form, setForm] = useState(isNew ? EMPTY : null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    let cancelled = false;
    api("/meta").then((m) => !cancelled && setMeta(m)).catch((e) => !cancelled && setError(e.message));
    if (!isNew) {
      api(`/products/${encodeURIComponent(id)}`)
        .then(({ product }) => {
          if (cancelled) return;
          setForm({
            ...product,
            subcategory: product.subcategory ?? "",
            premiumLine: product.premiumLine ?? "",
            price: product.price ?? "",
            mrp: product.mrp ?? "",
            hoverImageUrl: product.hoverImageUrl ?? "",
            hoverVideoUrl: product.hoverVideoUrl ?? "",
            badge: product.badge ?? "",
            saleEndsAt: toLocalInput(product.saleEndsAt),
            sizes: product.sizes.map((s) => ({ label: s.label, stockQty: s.stockQty ?? "", price: s.price ?? "" })),
          });
        })
        .catch((e) => !cancelled && setError(e.message));
    }
    return () => { cancelled = true; };
  }, [id, isNew]);

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));
  const setSize = (index, key, value) =>
    setForm((f) => ({ ...f, sizes: f.sizes.map((s, i) => (i === index ? { ...s, [key]: value } : s)) }));

  const onSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    const body = {
      ...form,
      price: form.price === "" ? null : Number(form.price),
      mrp: form.mrp === "" ? null : Number(form.mrp),
      badge: form.badge || null,
      saleEndsAt: form.onSale && form.saleEndsAt ? new Date(form.saleEndsAt).toISOString() : null,
      sizes: form.sizes.map((s) => ({
        label: s.label,
        price: s.price === "" ? null : Number(s.price),
        stockQty: s.stockQty === "" ? null : Number(s.stockQty),
      })),
    };
    try {
      const { product } = await api(isNew ? "/products" : `/products/${encodeURIComponent(id)}`, {
        method: isNew ? "POST" : "PUT",
        body,
      });
      toast(isNew ? "Product added — it's live on the store" : "Changes saved");
      if (isNew) router.replace(`/products/${product.id}`);
      else setForm((f) => ({ ...f, slug: product.slug }));
    } catch (e) {
      setError(e.message);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    try {
      const result = await api(`/products/${encodeURIComponent(id)}`, { method: "DELETE" });
      toast(result.deleted ? "Product deleted" : "Product has orders, so it was unpublished instead");
      router.push("/products");
    } catch (e) {
      toast(e.message, "error");
      setConfirmDelete(false);
    }
  };

  if (!form || !meta) {
    return error ? <div className="alert error">{error}</div> : <div className="loading">Loading…</div>;
  }

  const storeLink = `${storeUrl}/${form.category}`;
  // Until the admin ticks or unticks it, a new product follows its category: sarees
  // (draped, not stitched) start without Custom Tailor-Fit, everything else with it.
  const offersTailorFit =
    typeof form.offersTailorFit === "boolean"
      ? form.offersTailorFit
      : !(form.category === "saree" || form.premiumLine === "saree");
  const sellPrice = form.price === "" ? 0 : Number(form.price);
  const discount = form.mrp && sellPrice && Number(form.mrp) > sellPrice
    ? Math.round((1 - sellPrice / Number(form.mrp)) * 100)
    : 0;

  return (
    <form onSubmit={onSubmit}>
      <Link href="/products" className="crumb"><ArrowLeft size={14} /> Back to products</Link>
      <div className="page-head">
        <div>
          <h1>{isNew ? "Add Product" : "Edit Product"}</h1>
          <p>{isNew ? "Fill in the details below. Published products appear on the store immediately." : <span className="mono">{form.id}</span>}</p>
        </div>
        <div className="btn-row">
          {!isNew ? (
            <a className="btn" href={storeLink} target="_blank" rel="noreferrer"><ExternalLink size={16} /> View on store</a>
          ) : null}
          <button type="submit" className="btn primary" disabled={saving}>{saving ? "Saving…" : isNew ? "Add product" : "Save changes"}</button>
        </div>
      </div>

      {error ? <div className="alert error" role="alert">{error}</div> : null}

      <div className="form-layout">
        <div>
          <Card>
            <h3 className="section-title">Basic details</h3>
            <div className="form-grid">
              <label className="field span-2">
                <span>Title *</span>
                <input className="input" required maxLength={150} value={form.title} onChange={(e) => set("title", e.target.value)} placeholder="e.g. Rani Pink Kanjivaram Silk Saree" />
              </label>
              <label className="field">
                <span>Category *</span>
                <select
                  className="input"
                  value={form.category}
                  // Sections belong to one category, so a switch clears the old one.
                  onChange={(e) => setForm((f) => ({ ...f, category: e.target.value, subcategory: "" }))}
                >
                  {meta.categories.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
                </select>
                {!isNew ? <small>Changing category moves the product to that store page.</small> : null}
              </label>
              {meta.subcategories?.[form.category] ? (
                <label className="field">
                  <span>{form.category === "suits" ? "Suit type *" : "Section *"}</span>
                  <select
                    className="input"
                    required
                    value={form.subcategory}
                    onChange={(e) => set("subcategory", e.target.value)}
                  >
                    <option value="">Choose…</option>
                    {meta.subcategories[form.category].map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                  </select>
                  {form.category !== "suits" ? <small>The storefront menu section this product appears in.</small> : null}
                </label>
              ) : null}
              {form.category === "premium-design-collection" ? (
                <label className="field">
                  <span>Premium line *</span>
                  <select className="input" required value={form.premiumLine} onChange={(e) => set("premiumLine", e.target.value)}>
                    <option value="">Choose…</option>
                    {meta.premiumLines.map((s) => <option key={s} value={s}>{s.replace(/-/g, " ")}</option>)}
                  </select>
                </label>
              ) : null}
              <label className="field">
                <span>Badge</span>
                <select className="input" value={form.badge} onChange={(e) => set("badge", e.target.value)}>
                  <option value="">None</option>
                  {meta.badges.map((b) => <option key={b} value={b}>{b}</option>)}
                </select>
              </label>
              <label className="field">
                <span>Fabric *</span>
                <input className="input" required maxLength={100} value={form.fabric} onChange={(e) => set("fabric", e.target.value)} placeholder="Pure Kanjivaram Silk" />
              </label>
              <label className="field">
                <span>Colour *</span>
                <input className="input" required maxLength={100} value={form.color} onChange={(e) => set("color", e.target.value)} placeholder="Rani Pink" />
              </label>
              <label className="field span-2">
                <span>Work / craft</span>
                <input className="input" maxLength={100} value={form.work} onChange={(e) => set("work", e.target.value)} placeholder="Zari Border & Temple Pallu" />
              </label>
            </div>
          </Card>

          <Card>
            <h3 className="section-title">Pricing</h3>
            <div className="form-grid">
              <label className="field">
                <span>Actual price (₹)</span>
                <input className="input" type="number" min="0" step="1" value={form.mrp} onChange={(e) => set("mrp", e.target.value)} />
                <small>
                  {discount
                    ? `Struck through on the store — shows as ${discount}% off.`
                    : "The price before any discount. Leave empty if the piece is not discounted."}
                </small>
              </label>
              <label className="field">
                <span>Sell price (₹) *</span>
                <input className="input" type="number" min="0" step="1" required value={form.price} onChange={(e) => set("price", e.target.value)} />
                <small>What the shopper pays. A festival discount comes off the actual price above.</small>
              </label>
              <label className="check">
                <input type="checkbox" checked={form.onSale} onChange={(e) => set("onSale", e.target.checked)} />
                Show in "Products on Sale"
              </label>
              {form.onSale ? (
                <label className="field">
                  <span>Sale ends</span>
                  <input className="input" type="datetime-local" value={form.saleEndsAt} onChange={(e) => set("saleEndsAt", e.target.value)} />
                </label>
              ) : null}
            </div>
          </Card>

          <Card>
            <h3 className="section-title">Sizes &amp; stock</h3>
            <div className="chip-row">
              {Object.entries(SIZE_PRESETS).map(([name, sizes]) => (
                <button
                  key={name}
                  type="button"
                  className="chip"
                  onClick={() => set("sizes", sizes.map((s) => ({ ...s, price: form.sizes[0]?.price ?? "" })))}
                >
                  {name}
                </button>
              ))}
            </div>
            <table className="sizes-table">
              <thead>
                <tr><th>Size label</th><th>Sell price (₹)</th><th>Stock</th><th /></tr>
              </thead>
              <tbody>
                {form.sizes.map((size, index) => (
                  <tr key={index}>
                    <td><input className="input" required value={size.label} maxLength={40} onChange={(e) => setSize(index, "label", e.target.value)} aria-label="Size label" /></td>
                    <td><input className="input" type="number" min="0" step="1" value={size.price} placeholder={sellPrice ? String(sellPrice) : "Sell price"} onChange={(e) => setSize(index, "price", e.target.value)} aria-label="Sell price" /></td>
                    <td><input className="input" type="number" min="0" step="1" value={size.stockQty} placeholder="Made to order" onChange={(e) => setSize(index, "stockQty", e.target.value)} aria-label="Stock" /></td>
                    <td>
                      <button type="button" className="btn small ghost" disabled={form.sizes.length === 1} onClick={() => set("sizes", form.sizes.filter((_, i) => i !== index))} aria-label="Remove size">
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="btn-row" style={{ marginTop: 8 }}>
              <button type="button" className="btn small" onClick={() => set("sizes", [...form.sizes, { label: "", stockQty: 5, price: "" }])}>
                <Plus size={14} /> Add size
              </button>
              <span className="subtle">Leave a size&apos;s price empty to charge the sell price, and stock empty for made-to-order sizes.</span>
            </div>
          </Card>

          <Card>
            <h3 className="section-title">Pre-booking (made to order)</h3>
            <label className="check">
              <input
                type="checkbox"
                checked={Boolean(form.preBooking)}
                onChange={(e) =>
                  set("preBooking", e.target.checked ? { depositAmount: "", expectedDelivery: "4–6 weeks", slotsLeft: 10, note: "" } : null)
                }
              />
              Offer this piece for pre-booking
            </label>
            {form.preBooking ? (
              <div className="form-grid" style={{ marginTop: 10 }}>
                <label className="field">
                  <span>Booking amount (₹) *</span>
                  <input className="input" type="number" min="1" required value={form.preBooking.depositAmount} onChange={(e) => set("preBooking", { ...form.preBooking, depositAmount: e.target.value })} />
                  <small>Paid at checkout, per piece. The rest is due when the piece is ready.</small>
                </label>
                <label className="field">
                  <span>Slots left *</span>
                  <input className="input" type="number" min="0" step="1" required value={form.preBooking.slotsLeft} onChange={(e) => set("preBooking", { ...form.preBooking, slotsLeft: e.target.value })} />
                </label>
                <label className="field">
                  <span>Expected delivery</span>
                  <input className="input" value={form.preBooking.expectedDelivery} onChange={(e) => set("preBooking", { ...form.preBooking, expectedDelivery: e.target.value })} />
                </label>
                <label className="field span-2">
                  <span>Note for customers</span>
                  <textarea className="input" maxLength={300} value={form.preBooking.note} onChange={(e) => set("preBooking", { ...form.preBooking, note: e.target.value })} />
                </label>
              </div>
            ) : null}
          </Card>
        </div>

        <div>
          <Card>
            <h3 className="section-title">Photos &amp; video</h3>
            <div style={{ display: "grid", gap: 16 }}>
              <ImageUpload label="Main image" required value={form.imageUrl} onChange={(url) => set("imageUrl", url)} />
              <ImageUpload label="Hover image (optional)" small value={form.hoverImageUrl} onChange={(url) => set("hoverImageUrl", url)} />
              <VideoUpload label="Hover video (optional)" value={form.hoverVideoUrl} onChange={(url) => set("hoverVideoUrl", url)} />
            </div>
          </Card>

          <Card>
            <h3 className="section-title">Visibility</h3>
            <label className="check">
              <input type="checkbox" checked={form.isPublished} onChange={(e) => set("isPublished", e.target.checked)} />
              Published on the store
            </label>
            <label className="check">
              <input type="checkbox" checked={form.isNewArrival} onChange={(e) => set("isNewArrival", e.target.checked)} />
              Show in "New Arrivals"
            </label>
            <label className="check">
              <input type="checkbox" checked={offersTailorFit} onChange={(e) => set("offersTailorFit", e.target.checked)} />
              Offer Custom Tailor-Fit (customers send measurements for review)
            </label>
            <label className="check">
              <input type="checkbox" checked={form.isExclusive} onChange={(e) => set("isExclusive", e.target.checked)} />
              Show in "Exclusive Collection"
            </label>
          </Card>

          <Card>
            <h3 className="section-title">Rating &amp; reviews</h3>
            <p className="subtle" style={{ margin: "0 0 10px" }}>
              Shown on the store as "★ {Number(form.rating) > 0 ? Number(form.rating).toFixed(1) : "4.8"} · {Number(form.reviewCount) > 0 ? form.reviewCount : "31"} reviews" on the product card and pop-up.
            </p>
            <div className="form-grid">
              <label className="field">
                <span>Rating (0–5)</span>
                <input
                  className="input" type="number" min="0" max="5" step="0.1" inputMode="decimal"
                  value={form.rating ?? 0} onChange={(e) => set("rating", e.target.value)}
                />
              </label>
              <label className="field">
                <span>Number of reviews</span>
                <input
                  className="input" type="number" min="0" step="1" inputMode="numeric"
                  value={form.reviewCount ?? 0} onChange={(e) => set("reviewCount", e.target.value)}
                />
              </label>
            </div>
            <small className="subtle" style={{ display: "block", margin: "6px 0 10px" }}>
              Set both, or leave both at 0 to show no rating.
            </small>
            <label className="check">
              <input type="checkbox" checked={form.showRating !== false} onChange={(e) => set("showRating", e.target.checked)} />
              Show the rating on the store
            </label>
          </Card>

          {!isNew ? (
            <Card>
              <h3 className="section-title">Danger zone</h3>
              <button type="button" className="btn danger" onClick={() => setConfirmDelete(true)}>
                <Trash2 size={16} /> Delete product
              </button>
            </Card>
          ) : null}
        </div>
      </div>

      {confirmDelete ? (
        <ConfirmDialog
          title="Delete product?"
          message="It will be removed from the store. If it appears in customer orders it will be hidden instead."
          confirmLabel="Delete"
          danger
          onConfirm={remove}
          onCancel={() => setConfirmDelete(false)}
        />
      ) : null}
    </form>
  );
}

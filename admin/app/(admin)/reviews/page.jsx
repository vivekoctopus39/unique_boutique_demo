"use client";

import { useEffect, useState } from "react";
import { Eye, EyeOff, MapPin, MessageSquareQuote, Pencil, Plus, Star, Trash2 } from "lucide-react";
import { api } from "../../../src/api.js";
import { useAuth } from "../../../src/auth.jsx";
import { Card, ConfirmDialog, Thumb, useToast } from "../../../src/components/ui.jsx";
import ImageUpload from "../../../src/components/ImageUpload.jsx";

const TABS = [
  { value: "", label: "All" },
  { value: "live", label: "On store" },
  { value: "hidden", label: "Hidden" },
];

/** Today as YYYY-MM-DD in the admin's own time zone. */
function today() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

const emptyReview = () => ({
  customerName: "", location: "", rating: 5, body: "", imageUrl: "", reviewDate: today(), isPublished: true,
});

function formatDay(iso) {
  if (!iso) return "";
  const [y, m, d] = iso.split("-").map(Number);
  const month = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][m - 1];
  return `${d} ${month} ${y}`;
}

function Stars({ value, size = 14 }) {
  return (
    <span aria-label={`${value} out of 5 stars`} style={{ display: "inline-flex", gap: 2, color: "#d4a017" }}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} size={size} fill={n <= value ? "currentColor" : "none"} strokeWidth={1.5} aria-hidden="true" />
      ))}
    </span>
  );
}

function StarPicker({ value, onChange }) {
  return (
    <div role="radiogroup" aria-label="Rating" style={{ display: "flex", gap: 4 }}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={`${n} star${n > 1 ? "s" : ""}`}
          onClick={() => onChange(n)}
          style={{ background: "none", border: 0, padding: 2, cursor: "pointer", color: "#d4a017" }}
        >
          <Star size={24} fill={n <= value ? "currentColor" : "none"} strokeWidth={1.5} />
        </button>
      ))}
    </div>
  );
}

function ReviewEditor({ initial, onCancel, onSaved }) {
  const toast = useToast();
  const isNew = !initial.id;
  const [form, setForm] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      await api(isNew ? "/reviews" : `/reviews/${initial.id}`, { method: isNew ? "POST" : "PUT", body: form });
      toast(isNew ? `Review from ${form.customerName} added` : "Review updated");
      onSaved();
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card title={isNew ? "Add review" : `Edit review from ${initial.customerName}`} icon={MessageSquareQuote}>
      <form onSubmit={save}>
        {error ? <div className="alert error" role="alert">{error}</div> : null}
        <div className="category-editor-grid">
          <div className="form-grid">
            <label className="field">
              <span>Customer name *</span>
              <input className="input" required maxLength={80} value={form.customerName} onChange={(e) => set("customerName", e.target.value)} placeholder="e.g. Priya Sharma" />
            </label>
            <label className="field">
              <span>City</span>
              <input className="input" maxLength={80} value={form.location} onChange={(e) => set("location", e.target.value)} placeholder="e.g. Kolkata" />
            </label>
            <div className="field">
              <span>Rating *</span>
              <StarPicker value={form.rating} onChange={(n) => set("rating", n)} />
            </div>
            <label className="field">
              <span>Review date *</span>
              <input className="input" type="date" required max={today()} value={form.reviewDate} onChange={(e) => set("reviewDate", e.target.value)} />
            </label>
            <label className="field span-2">
              <span>Review *</span>
              <textarea className="input" required minLength={10} maxLength={1000} rows={5} value={form.body} onChange={(e) => set("body", e.target.value)} placeholder="What the customer said about their piece and the service." />
              <small>{form.body.length}/1000</small>
            </label>
            <label className="check span-2">
              <input type="checkbox" checked={form.isPublished} onChange={(e) => set("isPublished", e.target.checked)} />
              Show on the store's Customer Reviews section
            </label>
          </div>
          <ImageUpload label="Customer photo (optional)" small value={form.imageUrl} onChange={(url) => set("imageUrl", url)} />
        </div>
        <div className="btn-row" style={{ justifyContent: "flex-end", marginTop: 14 }}>
          <button type="button" className="btn" onClick={onCancel} disabled={saving}>Cancel</button>
          <button type="submit" className="btn primary" disabled={saving}>{saving ? "Saving…" : isNew ? "Add review" : "Save changes"}</button>
        </div>
      </form>
    </Card>
  );
}

export default function ReviewsPage() {
  const toast = useToast();
  const { storeUrl } = useAuth();
  const [tab, setTab] = useState("");
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [editing, setEditing] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const reload = () => setReloadKey((k) => k + 1);

  useEffect(() => {
    let cancelled = false;
    api(`/reviews?status=${tab}`)
      .then((d) => { if (cancelled) return; setData(d); setError(""); })
      .catch((e) => !cancelled && setError(e.message));
    return () => { cancelled = true; };
  }, [tab, reloadKey]);

  const togglePublished = async (r) => {
    try {
      await api(`/reviews/${r.id}`, { method: "PATCH", body: { isPublished: !r.isPublished } });
      toast(r.isPublished ? `${r.customerName}'s review hidden from the store` : `${r.customerName}'s review is on the store`);
      reload();
    } catch (err) {
      toast(err.message, "error");
    }
  };

  const remove = async () => {
    try {
      await api(`/reviews/${confirm.id}`, { method: "DELETE" });
      toast(`${confirm.customerName}'s review deleted`);
      reload();
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setConfirm(null);
    }
  };

  const openEditor = (review) => {
    setEditing(review ?? emptyReview());
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Reviews</h1>
          <p>Customer reviews shown in the store's "Customer Reviews" section, below Exhibitions.</p>
        </div>
        <div className="btn-row">
          <a className="btn" href={`${storeUrl}/#reviews`} target="_blank" rel="noreferrer">View on store</a>
          <button type="button" className="btn primary" onClick={() => openEditor(null)}><Plus size={16} /> Add review</button>
        </div>
      </div>

      {editing ? (
        <ReviewEditor key={editing.id ?? "new"} initial={editing} onCancel={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }} />
      ) : null}

      <Card title="All reviews" icon={MessageSquareQuote}>
        <div className="toolbar">
          <div className="tabs" role="tablist">
            {TABS.map((t) => (
              <button key={t.value || "all"} type="button" role="tab" aria-selected={tab === t.value} className={`tab ${tab === t.value ? "active" : ""}`} onClick={() => setTab(t.value)}>
                {t.label}
                <b>{data ? data.counts[t.value || "all"] : ""}</b>
              </button>
            ))}
          </div>
        </div>

        {error ? <div className="alert error">{error}</div> : null}

        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Customer</th><th>Rating</th><th>Review</th><th>Date</th><th>Store</th><th className="right">Actions</th></tr>
            </thead>
            <tbody>
              {!data ? (
                <tr><td colSpan={6} className="empty">Loading…</td></tr>
              ) : data.reviews.length === 0 ? (
                <tr>
                  <td colSpan={6} className="empty">
                    {tab === "" ? (
                      <>No reviews yet. <button type="button" className="link" style={{ background: "none", border: 0, cursor: "pointer" }} onClick={() => openEditor(null)}>Add the first review</button></>
                    ) : "Nothing here."}
                  </td>
                </tr>
              ) : (
                data.reviews.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <div className="cell-product">
                        {r.imageUrl ? <Thumb src={r.imageUrl} alt={r.customerName} /> : null}
                        <div>
                          <div style={{ fontWeight: 600 }}>{r.customerName}</div>
                          {r.location ? <div className="subtle"><MapPin size={12} style={{ verticalAlign: -1 }} /> {r.location}</div> : null}
                        </div>
                      </div>
                    </td>
                    <td style={{ whiteSpace: "nowrap" }}><Stars value={r.rating} /></td>
                    <td className="muted" style={{ maxWidth: 380 }}>
                      {r.body.length > 140 ? `${r.body.slice(0, 140)}…` : r.body}
                    </td>
                    <td style={{ whiteSpace: "nowrap" }}>{formatDay(r.reviewDate)}</td>
                    <td><span className={`pill ${r.isPublished ? "green" : "grey"}`}>{r.isPublished ? "Live" : "Hidden"}</span></td>
                    <td className="right">
                      <div className="btn-row" style={{ justifyContent: "flex-end" }}>
                        <button type="button" className="btn small" onClick={() => togglePublished(r)} title={r.isPublished ? "Hide from store" : "Show on store"} aria-label={r.isPublished ? `Hide ${r.customerName}'s review` : `Show ${r.customerName}'s review`}>
                          {r.isPublished ? <EyeOff size={14} /> : <Eye size={14} />}
                        </button>
                        <button type="button" className="btn small" onClick={() => openEditor(r)}><Pencil size={14} /> Edit</button>
                        <button type="button" className="btn small danger" onClick={() => setConfirm(r)} aria-label={`Delete ${r.customerName}'s review`}><Trash2 size={14} /></button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {confirm ? (
        <ConfirmDialog
          title="Delete review?"
          message={`${confirm.customerName}'s review will be removed for good. To keep it but take it off the store, hide it instead.`}
          confirmLabel="Delete"
          danger
          onConfirm={remove}
          onCancel={() => setConfirm(null)}
        />
      ) : null}
    </>
  );
}

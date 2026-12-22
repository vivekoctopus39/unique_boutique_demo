"use client";

import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Eye, EyeOff, GalleryHorizontal, Pencil, Plus, Trash2 } from "lucide-react";
import { api } from "../../../src/api.js";
import { useAuth } from "../../../src/auth.jsx";
import { Card, ConfirmDialog, useToast } from "../../../src/components/ui.jsx";
import ImageUpload from "../../../src/components/ImageUpload.jsx";

const EMPTY = {
  eyebrow: "", title: "", description: "", signature: "", imageUrl: "",
  ctaLabel: "Shop now", ctaHref: "/", tone: "cream", isPublished: true,
};

const TONES = [
  { value: "cream", label: "Warm white" },
  { value: "blush", label: "Blush" },
  { value: "brown", label: "Heritage brown" },
  { value: "rose", label: "Unique rose" },
];

const PAGES = [
  { href: "/", label: "Home" },
  { href: "/lehenga", label: "Lehengas" },
  { href: "/saree", label: "Sarees" },
  { href: "/suits", label: "Suits" },
  { href: "/premium-design-collection", label: "Premium design collection" },
];

function SlideEditor({ initial, onCancel, onSaved }) {
  const toast = useToast();
  const isNew = !initial.id;
  const [form, setForm] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const save = async (event) => {
    event.preventDefault();
    if (!form.imageUrl) {
      setError("Upload a photo first.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await api(isNew ? "/hero-slides" : `/hero-slides/${initial.id}`, { method: isNew ? "POST" : "PUT", body: form });
      toast(isNew ? "Slide added to the hero slider" : "Slide updated");
      onSaved();
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card title={isNew ? "Add slide" : `Edit "${initial.title}"`} icon={GalleryHorizontal}>
      <form onSubmit={save}>
        {error ? <div className="alert error" role="alert">{error}</div> : null}
        <div className="category-editor-grid">
          <div className="form-grid">
            <label className="field span-2">
              <span>Headline *</span>
              <input className="input" required minLength={2} maxLength={120} value={form.title} onChange={(e) => set("title", e.target.value)} placeholder="e.g. The art is in the detail." />
            </label>
            <label className="field span-2">
              <span>Small heading above (optional)</span>
              <input className="input" maxLength={80} value={form.eyebrow} onChange={(e) => set("eyebrow", e.target.value)} placeholder="e.g. Wedding Season 2027" />
            </label>
            <label className="field span-2">
              <span>Description (optional)</span>
              <textarea className="input" rows={3} maxLength={400} value={form.description} onChange={(e) => set("description", e.target.value)} />
            </label>
            <label className="field span-2">
              <span>Closing line (optional)</span>
              <input className="input" maxLength={140} value={form.signature} onChange={(e) => set("signature", e.target.value)} placeholder="Shown in italics under the description" />
            </label>
            <label className="field">
              <span>Button text</span>
              <input className="input" maxLength={40} value={form.ctaLabel} onChange={(e) => set("ctaLabel", e.target.value)} />
            </label>
            <label className="field">
              <span>Button link</span>
              <input className="input" list="hero-pages" maxLength={300} value={form.ctaHref} onChange={(e) => set("ctaHref", e.target.value)} placeholder="/lehenga" />
              <datalist id="hero-pages">
                {PAGES.map((p) => <option key={p.href} value={p.href}>{p.label}</option>)}
              </datalist>
              <small>A store page like /lehenga, or a full https:// link.</small>
            </label>
            <label className="field span-2">
              <span>Text panel colour</span>
              <select className="input" value={form.tone} onChange={(e) => set("tone", e.target.value)}>
                {TONES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
            </label>
            <label className="check span-2">
              <input type="checkbox" checked={form.isPublished} onChange={(e) => set("isPublished", e.target.checked)} />
              Show this slide on the store
            </label>
          </div>
          <div>
            <ImageUpload label="Photo" required value={form.imageUrl} onChange={(url) => set("imageUrl", url)} />
            <small className="subtle">Portrait or square photos work best (shown on the right half of the screen on desktop, above the text on phones).</small>
          </div>
        </div>
        <div className="btn-row" style={{ justifyContent: "flex-end", marginTop: 14 }}>
          <button type="button" className="btn" onClick={onCancel} disabled={saving}>Cancel</button>
          <button type="submit" className="btn primary" disabled={saving}>{saving ? "Saving…" : isNew ? "Add slide" : "Save changes"}</button>
        </div>
      </form>
    </Card>
  );
}

export default function HeroSliderPage() {
  const toast = useToast();
  const { storeUrl } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [editing, setEditing] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [busy, setBusy] = useState("");
  const reload = () => setReloadKey((k) => k + 1);

  useEffect(() => {
    let cancelled = false;
    api("/hero-slides")
      .then((d) => { if (cancelled) return; setData(d); setError(""); })
      .catch((e) => !cancelled && setError(e.message));
    return () => { cancelled = true; };
  }, [reloadKey]);

  const patch = async (slide, body, message) => {
    setBusy(slide.id);
    try {
      await api(`/hero-slides/${slide.id}`, { method: "PATCH", body });
      if (message) toast(message);
      reload();
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setBusy("");
    }
  };

  const remove = async () => {
    try {
      await api(`/hero-slides/${confirm.id}`, { method: "DELETE" });
      toast(`"${confirm.title}" deleted`);
      reload();
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setConfirm(null);
    }
  };

  const openEditor = (slide) => {
    setEditing(slide ? { ...slide } : { ...EMPTY });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const slides = data?.slides ?? [];
  const live = slides.filter((s) => s.isPublished).length;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Hero Slider</h1>
          <p>The large slider at the very top of the store's home page. Slides rotate in the order below.</p>
        </div>
        <div className="btn-row">
          <a className="btn" href={storeUrl || "/"} target="_blank" rel="noreferrer">View on store</a>
          <button type="button" className="btn primary" onClick={() => openEditor(null)}><Plus size={16} /> Add slide</button>
        </div>
      </div>

      {editing ? (
        <SlideEditor
          key={editing.id ?? "new"}
          initial={editing}
          onCancel={() => setEditing(null)}
          onSaved={() => { setEditing(null); reload(); }}
        />
      ) : null}

      <Card title={`Slide order · ${live} on the store`} icon={GalleryHorizontal}>
        {error ? <div className="alert error">{error}</div> : null}
        <p className="subtle" style={{ margin: "-6px 4px 12px" }}>
          The slider is hidden on the store while no slide is shown. Changes appear on the store within moments.
        </p>
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th style={{ width: 70 }}>#</th><th>Slide</th><th>Button</th><th>Store</th><th className="right">Actions</th></tr>
            </thead>
            <tbody>
              {!data ? (
                <tr><td colSpan={5} className="empty">Loading…</td></tr>
              ) : slides.length === 0 ? (
                <tr>
                  <td colSpan={5} className="empty">
                    No slides yet. <button type="button" className="link" style={{ background: "none", border: 0, cursor: "pointer" }} onClick={() => openEditor(null)}>Add the first slide</button>
                  </td>
                </tr>
              ) : (
                slides.map((s, i) => (
                  <tr key={s.id}>
                    <td>
                      <div className="btn-row" style={{ gap: 4 }}>
                        <button type="button" className="btn small ghost" disabled={i === 0 || busy === s.id} onClick={() => patch(s, { move: "up" })} aria-label={`Move "${s.title}" earlier`}><ArrowUp size={14} /></button>
                        <button type="button" className="btn small ghost" disabled={i === slides.length - 1 || busy === s.id} onClick={() => patch(s, { move: "down" })} aria-label={`Move "${s.title}" later`}><ArrowDown size={14} /></button>
                      </div>
                    </td>
                    <td>
                      <div className="cell-product">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={s.imageUrl} alt="" style={{ width: 64, height: 48, objectFit: "cover", borderRadius: 6, background: "#1f1513" }} />
                        <div>
                          <div style={{ fontWeight: 600 }}>{s.title}</div>
                          {s.eyebrow ? <div className="muted" style={{ fontSize: 12 }}>{s.eyebrow}</div> : null}
                        </div>
                      </div>
                    </td>
                    <td className="muted">{s.ctaLabel} → {s.ctaHref}</td>
                    <td><span className={`pill ${s.isPublished ? "green" : "grey"}`}>{s.isPublished ? "Live" : "Hidden"}</span></td>
                    <td className="right">
                      <div className="btn-row" style={{ justifyContent: "flex-end" }}>
                        <button
                          type="button" className="btn small" disabled={busy === s.id}
                          onClick={() => patch(s, { isPublished: !s.isPublished }, s.isPublished ? `"${s.title}" hidden from the store` : `"${s.title}" is on the store`)}
                          title={s.isPublished ? "Hide from store" : "Show on store"}
                          aria-label={s.isPublished ? `Hide "${s.title}"` : `Show "${s.title}"`}
                        >
                          {s.isPublished ? <EyeOff size={14} /> : <Eye size={14} />}
                        </button>
                        <button type="button" className="btn small" onClick={() => openEditor(s)}><Pencil size={14} /> Edit</button>
                        <button type="button" className="btn small danger" onClick={() => setConfirm(s)} aria-label={`Delete "${s.title}"`}><Trash2 size={14} /></button>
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
          title="Delete slide?"
          message={`"${confirm.title}" will be removed from the hero slider. To keep it but take it off the store, hide it instead.`}
          confirmLabel="Delete"
          danger
          onConfirm={remove}
          onCancel={() => setConfirm(null)}
        />
      ) : null}
    </>
  );
}

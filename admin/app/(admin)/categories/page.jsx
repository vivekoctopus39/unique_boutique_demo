"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp, Eye, EyeOff, ExternalLink, FolderOpen, Pencil } from "lucide-react";
import { api } from "../../../src/api.js";
import { useAuth } from "../../../src/auth.jsx";
import { formatDateTime } from "../../../src/format.js";
import { Card, useToast } from "../../../src/components/ui.jsx";
import ImageUpload from "../../../src/components/ImageUpload.jsx";

function CategoryEditor({ category, onCancel, onSaved }) {
  const toast = useToast();
  const [form, setForm] = useState({
    navLabel: category.navLabel,
    title: category.title,
    eyebrow: category.eyebrow,
    description: category.description,
    bannerUrl: category.bannerUrl,
    isVisible: category.isVisible,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      await api(`/categories/${category.slug}`, { method: "PUT", body: form });
      toast(`${form.title} updated on the store`);
      onSaved();
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={save} className="category-editor">
      {error ? <div className="alert error" role="alert">{error}</div> : null}
      <div className="category-editor-grid">
        <div className="form-grid">
          <label className="field">
            <span>Menu label *</span>
            <input className="input" required maxLength={40} value={form.navLabel} onChange={(e) => set("navLabel", e.target.value)} />
            <small>Shown in the top navigation.</small>
          </label>
          <label className="field">
            <span>Page title *</span>
            <input className="input" required maxLength={80} value={form.title} onChange={(e) => set("title", e.target.value)} />
            <small>Heading on the category banner.</small>
          </label>
          <label className="field span-2">
            <span>Tagline</span>
            <input className="input" maxLength={80} value={form.eyebrow} onChange={(e) => set("eyebrow", e.target.value)} placeholder="e.g. Handloom & heritage" />
          </label>
          <label className="field span-2">
            <span>Description</span>
            <textarea className="input" rows={4} maxLength={400} value={form.description} onChange={(e) => set("description", e.target.value)} />
            <small>{form.description.length}/400 · also used for search engines.</small>
          </label>
          <label className="check span-2">
            <input type="checkbox" checked={form.isVisible} onChange={(e) => set("isVisible", e.target.checked)} />
            Visible on the store (unticking removes it from the menu and hides the page and its products)
          </label>
        </div>
        <ImageUpload label="Banner image" required small value={form.bannerUrl} onChange={(url) => set("bannerUrl", url)} />
      </div>
      <div className="btn-row" style={{ justifyContent: "flex-end", marginTop: 14 }}>
        <button type="button" className="btn" onClick={onCancel} disabled={saving}>Cancel</button>
        <button type="submit" className="btn primary" disabled={saving}>{saving ? "Saving…" : "Save category"}</button>
      </div>
    </form>
  );
}

export default function CategoriesPage() {
  const toast = useToast();
  const { storeUrl } = useAuth();
  const [categories, setCategories] = useState(null);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);
  const reload = () => setReloadKey((k) => k + 1);

  useEffect(() => {
    let cancelled = false;
    api("/categories")
      .then((d) => { if (cancelled) return; setCategories(d.categories); setError(""); })
      .catch((e) => !cancelled && setError(e.message));
    return () => { cancelled = true; };
  }, [reloadKey]);

  const move = async (index, delta) => {
    const next = [...categories];
    const [item] = next.splice(index, 1);
    next.splice(index + delta, 0, item);
    setCategories(next);
    try {
      await api("/categories/order", { method: "PATCH", body: { slugs: next.map((c) => c.slug) } });
      toast("Menu order saved");
    } catch (e) {
      toast(e.message, "error");
      reload();
    }
  };

  const toggleVisible = async (category) => {
    try {
      await api(`/categories/${category.slug}`, { method: "PUT", body: { ...category, isVisible: !category.isVisible } });
      toast(category.isVisible ? `${category.title} hidden from the store` : `${category.title} is visible again`);
      reload();
    } catch (e) {
      toast(e.message, "error");
    }
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Categories</h1>
          <p>Control how each section reads on the store: menu name, banner, wording, order and visibility.</p>
        </div>
      </div>

      {error ? <div className="alert error">{error}</div> : null}
      {!categories && !error ? <div className="loading">Loading categories…</div> : null}

      {categories ? (
        <Card title="Store sections" icon={FolderOpen}>
          <p className="subtle" style={{ margin: "-6px 4px 14px" }}>
            The order below is the order of the top navigation. Products are assigned to a category from the product form.
          </p>
          <ul className="category-list">
            {categories.map((c, index) => (
              <li key={c.slug} className={`category-row ${c.isVisible ? "" : "is-hidden"}`}>
                <div className="category-summary">
                  <div className="reorder">
                    <button type="button" className="btn small ghost" disabled={index === 0} onClick={() => move(index, -1)} aria-label={`Move ${c.title} up`}><ArrowUp size={16} /></button>
                    <span className="mono subtle">{index + 1}</span>
                    <button type="button" className="btn small ghost" disabled={index === categories.length - 1} onClick={() => move(index, 1)} aria-label={`Move ${c.title} down`}><ArrowDown size={16} /></button>
                  </div>
                  <div className="category-banner">
                    <img src={c.bannerUrl} alt="" loading="lazy" />
                    <div><small>{c.eyebrow}</small><strong>{c.title}</strong></div>
                  </div>
                  <div className="category-meta">
                    <div className="category-name">{c.navLabel}<span className="mono subtle">/{c.slug}</span></div>
                    <p className="muted category-desc">{c.description}</p>
                    <div className="btn-row subtle">
                      <span className={`pill ${c.isVisible ? "green" : "grey"}`}>{c.isVisible ? "Visible" : "Hidden"}</span>
                      <Link className="link" href={`/products?category=${c.slug}`}>
                        {c.liveProducts} live{c.totalProducts !== c.liveProducts ? ` · ${c.totalProducts - c.liveProducts} hidden` : ""} products
                      </Link>
                      <span>Updated {formatDateTime(c.updatedAt)}</span>
                    </div>
                  </div>
                  <div className="btn-row category-actions">
                    <button type="button" className="btn small" onClick={() => toggleVisible(c)} title={c.isVisible ? "Hide from store" : "Show on store"}>
                      {c.isVisible ? <EyeOff size={14} /> : <Eye size={14} />} {c.isVisible ? "Hide" : "Show"}
                    </button>
                    <a className="btn small" href={`${storeUrl}/${c.slug}`} target="_blank" rel="noreferrer" title="View on store"><ExternalLink size={14} /></a>
                    <button type="button" className="btn small primary" onClick={() => setEditing(editing === c.slug ? null : c.slug)}><Pencil size={14} /> Edit</button>
                  </div>
                </div>
                {editing === c.slug ? (
                  <CategoryEditor category={c} onCancel={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }} />
                ) : null}
              </li>
            ))}
          </ul>
        </Card>
      ) : null}
    </>
  );
}

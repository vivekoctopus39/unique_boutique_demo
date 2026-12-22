"use client";

import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Clapperboard, Eye, EyeOff, Pencil, Plus, Trash2 } from "lucide-react";
import { api } from "../../../src/api.js";
import { useAuth } from "../../../src/auth.jsx";
import { CATEGORY_LABEL } from "../../../src/format.js";
import { Card, ConfirmDialog, useToast } from "../../../src/components/ui.jsx";
import ImageUpload from "../../../src/components/ImageUpload.jsx";
import VideoUpload from "../../../src/components/VideoUpload.jsx";

const EMPTY = { title: "", videoUrl: "", posterUrl: "", productId: "", isPublished: true };

function VideoEditor({ initial, products, onCancel, onSaved }) {
  const toast = useToast();
  const isNew = !initial.id;
  const [form, setForm] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const save = async (event) => {
    event.preventDefault();
    if (!form.videoUrl) {
      setError("Upload the video first.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await api(isNew ? "/showcase-videos" : `/showcase-videos/${initial.id}`, { method: isNew ? "POST" : "PUT", body: form });
      toast(isNew ? `"${form.title}" added to the showcase` : "Video updated");
      onSaved();
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card title={isNew ? "Add showcase video" : `Edit "${initial.title}"`} icon={Clapperboard}>
      <form onSubmit={save}>
        {error ? <div className="alert error" role="alert">{error}</div> : null}
        <div className="category-editor-grid">
          <div className="form-grid">
            <label className="field span-2">
              <span>Title *</span>
              <input className="input" required minLength={2} maxLength={120} value={form.title} onChange={(e) => set("title", e.target.value)} placeholder="e.g. Ruby Red Chikankari Saree" />
              <small>Shown under the video on the store.</small>
            </label>
            <label className="field span-2">
              <span>Product in this video</span>
              <select className="input" value={form.productId} onChange={(e) => set("productId", e.target.value)}>
                <option value="">None — no "Shop now" link</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title} · {CATEGORY_LABEL[p.category] ?? p.category}{p.isPublished ? "" : " (hidden)"}
                  </option>
                ))}
              </select>
              <small>Adds a "Shop now" link to the product's collection page.</small>
            </label>
            <label className="check span-2">
              <input type="checkbox" checked={form.isPublished} onChange={(e) => set("isPublished", e.target.checked)} />
              Show in the store's Product Showcase section
            </label>
            <div className="span-2">
              <ImageUpload label="Cover image (optional)" small value={form.posterUrl} onChange={(url) => set("posterUrl", url)} />
              <small className="subtle">Shown while the video loads. Without one, the video's first frame is used.</small>
            </div>
          </div>
          <VideoUpload
            label="Video *"
            maxMb={50}
            value={form.videoUrl}
            onChange={(url) => set("videoUrl", url)}
            hint="Vertical (9:16) clips of 10–30 seconds work best. Plays muted in the middle of the carousel; shoppers can turn the sound on."
          />
        </div>
        <div className="btn-row" style={{ justifyContent: "flex-end", marginTop: 14 }}>
          <button type="button" className="btn" onClick={onCancel} disabled={saving}>Cancel</button>
          <button type="submit" className="btn primary" disabled={saving}>{saving ? "Saving…" : isNew ? "Add video" : "Save changes"}</button>
        </div>
      </form>
    </Card>
  );
}

export default function ShowcaseVideosPage() {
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
    api("/showcase-videos")
      .then((d) => { if (cancelled) return; setData(d); setError(""); })
      .catch((e) => !cancelled && setError(e.message));
    return () => { cancelled = true; };
  }, [reloadKey]);

  // Uploaded clips are served by the store as well as the admin; /videos/… files only by the store.
  const src = (url) => (url.startsWith("/videos/") ? `${storeUrl}${url}` : url);

  const patch = async (video, body, message) => {
    setBusy(video.id);
    try {
      await api(`/showcase-videos/${video.id}`, { method: "PATCH", body });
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
      await api(`/showcase-videos/${confirm.id}`, { method: "DELETE" });
      toast(`"${confirm.title}" deleted`);
      reload();
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setConfirm(null);
    }
  };

  const openEditor = (video) => {
    setEditing(video ? { ...video } : { ...EMPTY });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const videos = data?.videos ?? [];
  const live = videos.filter((v) => v.isPublished).length;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Showcase Videos</h1>
          <p>Vertical product videos in the home page "Product Showcase" carousel, just above the live-shopping section.</p>
        </div>
        <div className="btn-row">
          <a className="btn" href={`${storeUrl}/#product-showcase`} target="_blank" rel="noreferrer">View on store</a>
          <button type="button" className="btn primary" onClick={() => openEditor(null)}><Plus size={16} /> Add video</button>
        </div>
      </div>

      {editing ? (
        <VideoEditor
          key={editing.id ?? "new"}
          initial={editing}
          products={data?.products ?? []}
          onCancel={() => setEditing(null)}
          onSaved={() => { setEditing(null); reload(); }}
        />
      ) : null}

      <Card title={`Carousel order · ${live} on the store`} icon={Clapperboard}>
        {error ? <div className="alert error">{error}</div> : null}
        <p className="subtle" style={{ margin: "-6px 4px 12px" }}>
          The first video opens in the middle of the carousel. The section is hidden on the store while no video is shown.
        </p>
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th style={{ width: 70 }}>#</th><th>Video</th><th>Product</th><th>Store</th><th className="right">Actions</th></tr>
            </thead>
            <tbody>
              {!data ? (
                <tr><td colSpan={5} className="empty">Loading…</td></tr>
              ) : videos.length === 0 ? (
                <tr>
                  <td colSpan={5} className="empty">
                    No videos yet. <button type="button" className="link" style={{ background: "none", border: 0, cursor: "pointer" }} onClick={() => openEditor(null)}>Add the first video</button>
                  </td>
                </tr>
              ) : (
                videos.map((v, i) => (
                  <tr key={v.id}>
                    <td>
                      <div className="btn-row" style={{ gap: 4 }}>
                        <button type="button" className="btn small ghost" disabled={i === 0 || busy === v.id} onClick={() => patch(v, { move: "up" })} aria-label={`Move "${v.title}" earlier`}><ArrowUp size={14} /></button>
                        <button type="button" className="btn small ghost" disabled={i === videos.length - 1 || busy === v.id} onClick={() => patch(v, { move: "down" })} aria-label={`Move "${v.title}" later`}><ArrowDown size={14} /></button>
                      </div>
                    </td>
                    <td>
                      <div className="cell-product">
                        <video
                          src={src(v.videoUrl)}
                          poster={v.posterUrl || undefined}
                          muted
                          playsInline
                          preload="metadata"
                          style={{ width: 40, height: 64, objectFit: "cover", borderRadius: 6, background: "#1f1513" }}
                          onMouseEnter={(e) => e.currentTarget.play().catch(() => {})}
                          onMouseLeave={(e) => { e.currentTarget.pause(); e.currentTarget.currentTime = 0; }}
                          aria-label={`${v.title} preview`}
                        />
                        <div style={{ fontWeight: 600 }}>{v.title}</div>
                      </div>
                    </td>
                    <td className="muted">{v.productTitle || "—"}</td>
                    <td><span className={`pill ${v.isPublished ? "green" : "grey"}`}>{v.isPublished ? "Live" : "Hidden"}</span></td>
                    <td className="right">
                      <div className="btn-row" style={{ justifyContent: "flex-end" }}>
                        <button
                          type="button" className="btn small" disabled={busy === v.id}
                          onClick={() => patch(v, { isPublished: !v.isPublished }, v.isPublished ? `"${v.title}" hidden from the store` : `"${v.title}" is on the store`)}
                          title={v.isPublished ? "Hide from store" : "Show on store"}
                          aria-label={v.isPublished ? `Hide "${v.title}"` : `Show "${v.title}"`}
                        >
                          {v.isPublished ? <EyeOff size={14} /> : <Eye size={14} />}
                        </button>
                        <button type="button" className="btn small" onClick={() => openEditor(v)}><Pencil size={14} /> Edit</button>
                        <button type="button" className="btn small danger" onClick={() => setConfirm(v)} aria-label={`Delete "${v.title}"`}><Trash2 size={14} /></button>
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
          title="Delete video?"
          message={`"${confirm.title}" will be removed from the showcase. To keep it but take it off the store, hide it instead.`}
          confirmLabel="Delete"
          danger
          onConfirm={remove}
          onCancel={() => setConfirm(null)}
        />
      ) : null}
    </>
  );
}

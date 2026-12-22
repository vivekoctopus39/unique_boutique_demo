"use client";

import { useEffect, useState } from "react";
import { CalendarDays, Clock, Eye, EyeOff, MapPin, Pencil, Plus, Trash2 } from "lucide-react";
import { api } from "../../../src/api.js";
import { useAuth } from "../../../src/auth.jsx";
import { Card, ConfirmDialog, Thumb, useToast } from "../../../src/components/ui.jsx";
import ImageUpload from "../../../src/components/ImageUpload.jsx";

const TABS = [
  { value: "upcoming", label: "Upcoming" },
  { value: "live", label: "On now" },
  { value: "past", label: "Past" },
  { value: "hidden", label: "Hidden" },
  { value: "", label: "All" },
];

const STATUS_PILL = {
  upcoming: { label: "Upcoming", tone: "blue" },
  live: { label: "On now", tone: "green" },
  past: { label: "Past", tone: "grey" },
};

const EMPTY = {
  city: "", state: "", venue: "", area: "", startDate: "", endDate: "",
  timing: "11:00 AM – 8:00 PM", imageUrl: "", isPublished: true,
  showOnHome: true, homeTagline: "",
};

function formatDay(iso) {
  if (!iso) return "";
  const [y, m, d] = iso.split("-").map(Number);
  const month = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][m - 1];
  return `${d} ${month} ${y}`;
}

function dateRange(start, end) {
  return start === end ? formatDay(start) : `${formatDay(start)} – ${formatDay(end)}`;
}

/** Same rule as the API: status follows the dates, in India time. */
function statusFor(start, end) {
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  if (end < today) return "past";
  return start <= today ? "live" : "upcoming";
}

function ExhibitionEditor({ initial, onCancel, onSaved }) {
  const toast = useToast();
  const isNew = !initial.id;
  const [form, setForm] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));
  const status = form.startDate && form.endDate ? statusFor(form.startDate, form.endDate) : null;

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const { exhibition } = await api(isNew ? "/exhibitions" : `/exhibitions/${initial.id}`, { method: isNew ? "POST" : "PUT", body: form });
      toast(`${exhibition.city} ${isNew ? "added" : "updated"} – now under "${STATUS_PILL[exhibition.status].label}"`);
      onSaved(exhibition);
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card title={isNew ? "Add exhibition" : `Edit ${initial.city}`} icon={CalendarDays}>
      <form onSubmit={save}>
        {error ? <div className="alert error" role="alert">{error}</div> : null}
        <div className="category-editor-grid">
          <div className="form-grid">
            <label className="field">
              <span>City / locality *</span>
              <input className="input" required maxLength={80} value={form.city} onChange={(e) => set("city", e.target.value)} placeholder="e.g. Salt Lake" />
              <small>Card headline.</small>
            </label>
            <label className="field">
              <span>State *</span>
              <input className="input" required maxLength={80} value={form.state} onChange={(e) => set("state", e.target.value)} placeholder="e.g. West Bengal" />
            </label>
            <label className="field">
              <span>Venue *</span>
              <input className="input" required maxLength={120} value={form.venue} onChange={(e) => set("venue", e.target.value)} placeholder="e.g. Bidhannagar Community Hall" />
            </label>
            <label className="field">
              <span>Area / landmark</span>
              <input className="input" maxLength={120} value={form.area} onChange={(e) => set("area", e.target.value)} placeholder="e.g. Sector 1, Salt Lake City" />
            </label>
            <label className="field">
              <span>Start date *</span>
              <input className="input" type="date" required value={form.startDate} onChange={(e) => {
                const v = e.target.value;
                setForm((f) => ({ ...f, startDate: v, endDate: !f.endDate || f.endDate < v ? v : f.endDate }));
              }} />
            </label>
            <label className="field">
              <span>End date *</span>
              <input className="input" type="date" required min={form.startDate || undefined} value={form.endDate} onChange={(e) => set("endDate", e.target.value)} />
            </label>
            {status ? (
              <div className={`alert span-2 ${status === "past" ? "warn" : "info"}`} role="status" style={{ margin: 0 }}>
                {status === "past"
                  ? `These dates are already over (${dateRange(form.startDate, form.endDate)}), so it will be listed under "Past". Check the month and year if you meant a new date.`
                  : `${dateRange(form.startDate, form.endDate)}: will be listed under "${STATUS_PILL[status].label}".`}
              </div>
            ) : null}
            <label className="field span-2">
              <span>Timing</span>
              <input className="input" maxLength={60} value={form.timing} onChange={(e) => set("timing", e.target.value)} placeholder="11:00 AM – 8:00 PM" />
            </label>
            <label className="check span-2">
              <input type="checkbox" checked={form.isPublished} onChange={(e) => set("isPublished", e.target.checked)} />
              Show on the store's Exhibitions section
            </label>
            <label className="check span-2">
              <input type="checkbox" checked={form.showOnHome} disabled={!form.isPublished} onChange={(e) => set("showOnHome", e.target.checked)} />
              Highlight in the top sliding bar on every page while it's upcoming or on (the two soonest are shown)
            </label>
            {form.showOnHome && form.isPublished ? (
              <label className="field span-2">
                <span>Promo line</span>
                <input className="input" maxLength={160} value={form.homeTagline} onChange={(e) => set("homeTagline", e.target.value)} placeholder={`Optional, e.g. "New bridal trunk show — book a trial slot"`} />
              </label>
            ) : null}
            <p className="subtle span-2" style={{ margin: 0 }}>
              It moves from "Upcoming" to "Past" on its own once the last day is over. Upcoming cards get a WhatsApp enquiry button.
            </p>
          </div>
          <ImageUpload label="Card photo" required small value={form.imageUrl} onChange={(url) => set("imageUrl", url)} />
        </div>
        <div className="btn-row" style={{ justifyContent: "flex-end", marginTop: 14 }}>
          <button type="button" className="btn" onClick={onCancel} disabled={saving}>Cancel</button>
          <button type="submit" className="btn primary" disabled={saving}>{saving ? "Saving…" : isNew ? "Add exhibition" : "Save changes"}</button>
        </div>
      </form>
    </Card>
  );
}

export default function ExhibitionsPage() {
  const toast = useToast();
  const { storeUrl } = useAuth();
  const [tab, setTab] = useState("upcoming");
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [editing, setEditing] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const reload = () => setReloadKey((k) => k + 1);

  useEffect(() => {
    let cancelled = false;
    api(`/exhibitions?status=${tab}`)
      .then((d) => { if (cancelled) return; setData(d); setError(""); })
      .catch((e) => !cancelled && setError(e.message));
    return () => { cancelled = true; };
  }, [tab, reloadKey]);

  const togglePublished = async (e) => {
    try {
      await api(`/exhibitions/${e.id}`, { method: "PATCH", body: { isPublished: !e.isPublished } });
      toast(e.isPublished ? `${e.city} hidden from the store` : `${e.city} is visible on the store`);
      reload();
    } catch (err) {
      toast(err.message, "error");
    }
  };

  const remove = async () => {
    try {
      await api(`/exhibitions/${confirm.id}`, { method: "DELETE" });
      toast(`${confirm.city} exhibition deleted`);
      reload();
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setConfirm(null);
    }
  };

  // Follow the saved exhibition to the tab it now belongs in, so it doesn't seem to vanish.
  const handleSaved = (exhibition) => {
    setEditing(null);
    const stillListed = tab === "" || (tab === "hidden" && !exhibition.isPublished);
    if (!stillListed) setTab(exhibition.status);
    reload();
  };

  const openEditor = (exhibition) => {
    setEditing(exhibition ?? { ...EMPTY });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Exhibitions</h1>
          <p>Pop-ups and trunk shows listed in the store's "Meet us in person" section.</p>
        </div>
        <div className="btn-row">
          <a className="btn" href={`${storeUrl}/#exhibition`} target="_blank" rel="noreferrer">View on store</a>
          <button type="button" className="btn primary" onClick={() => openEditor(null)}><Plus size={16} /> Add exhibition</button>
        </div>
      </div>

      {editing ? (
        <ExhibitionEditor key={editing.id ?? "new"} initial={editing} onCancel={() => setEditing(null)} onSaved={handleSaved} />
      ) : null}

      <Card title="Schedule" icon={CalendarDays}>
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
              <tr><th>Exhibition</th><th>Dates</th><th>Timing</th><th>Status</th><th>Store</th><th className="right">Actions</th></tr>
            </thead>
            <tbody>
              {!data ? (
                <tr><td colSpan={6} className="empty">Loading…</td></tr>
              ) : data.exhibitions.length === 0 ? (
                <tr>
                  <td colSpan={6} className="empty">
                    {tab === "upcoming" ? (
                      <>Nothing scheduled. <button type="button" className="link" style={{ background: "none", border: 0, cursor: "pointer" }} onClick={() => openEditor(null)}>Add the next exhibition</button></>
                    ) : "Nothing here."}
                  </td>
                </tr>
              ) : (
                data.exhibitions.map((e) => (
                  <tr key={e.id}>
                    <td>
                      <div className="cell-product">
                        <Thumb src={e.imageUrl} alt={e.city} />
                        <div>
                          <div style={{ fontWeight: 600 }}>{e.city}, {e.state}</div>
                          <div className="subtle"><MapPin size={12} style={{ verticalAlign: -1 }} /> {e.venue}{e.area ? ` · ${e.area}` : ""}</div>
                        </div>
                      </div>
                    </td>
                    <td style={{ whiteSpace: "nowrap" }}>{dateRange(e.startDate, e.endDate)}</td>
                    <td className="muted" style={{ whiteSpace: "nowrap" }}>{e.timing ? <><Clock size={12} style={{ verticalAlign: -1 }} /> {e.timing}</> : "—"}</td>
                    <td><span className={`pill ${STATUS_PILL[e.status].tone}`}>{STATUS_PILL[e.status].label}</span></td>
                    <td>
                      <span className={`pill ${e.isPublished ? "green" : "grey"}`}>{e.isPublished ? "Live" : "Hidden"}</span>
                      {e.isPublished && e.showOnHome && e.status !== "past" ? (
                        <div style={{ marginTop: 4 }}><span className="pill blue">In top sliding bar</span></div>
                      ) : null}
                    </td>
                    <td className="right">
                      <div className="btn-row" style={{ justifyContent: "flex-end" }}>
                        <button type="button" className="btn small" onClick={() => togglePublished(e)} title={e.isPublished ? "Hide from store" : "Show on store"} aria-label={e.isPublished ? `Hide ${e.city}` : `Show ${e.city}`}>
                          {e.isPublished ? <EyeOff size={14} /> : <Eye size={14} />}
                        </button>
                        <button type="button" className="btn small" onClick={() => openEditor(e)}><Pencil size={14} /> Edit</button>
                        <button type="button" className="btn small danger" onClick={() => setConfirm(e)} aria-label={`Delete ${e.city}`}><Trash2 size={14} /></button>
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
          title="Delete exhibition?"
          message={`${confirm.city} (${dateRange(confirm.startDate, confirm.endDate)}) will be removed. To keep it on record but off the store, hide it instead.`}
          confirmLabel="Delete"
          danger
          onConfirm={remove}
          onCancel={() => setConfirm(null)}
        />
      ) : null}
    </>
  );
}

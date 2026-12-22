"use client";

import { useEffect, useState } from "react";
import { Radio } from "lucide-react";
import { api } from "../../../src/api.js";
import { useAuth } from "../../../src/auth.jsx";
import { formatDateTime } from "../../../src/format.js";
import { Card, useToast } from "../../../src/components/ui.jsx";
import ImageUpload from "../../../src/components/ImageUpload.jsx";

const NAMES = { facebook: "Facebook Live", instagram: "Instagram Live" };
const EMPTY_REPLAY = { title: "", url: "", image: "" };

/** Always three replay rows in the form; empty ones are skipped on save. */
const withReplayRows = (channel) => ({
  ...channel,
  replays: [...channel.replays, EMPTY_REPLAY, EMPTY_REPLAY, EMPTY_REPLAY].slice(0, 3),
});

function ChannelForm({ initial, onSaved }) {
  const toast = useToast();
  const [form, setForm] = useState(() => withReplayRows(initial));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const isFacebook = form.platform === "facebook";
  const name = NAMES[form.platform];
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));
  const setReplay = (i, key, value) =>
    setForm((f) => ({ ...f, replays: f.replays.map((r, j) => (j === i ? { ...r, [key]: value } : r)) }));

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const { channel } = await api(`/live/${form.platform}`, { method: "PUT", body: form });
      setForm(withReplayRows(channel));
      onSaved(channel);
      toast(`${name} saved — the store shows it right away`);
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card title={name} icon={Radio}>
      <form onSubmit={save}>
        {error ? <div className="alert error" role="alert">{error}</div> : null}

        <label className="check">
          <input type="checkbox" checked={form.isEnabled} onChange={(e) => set("isEnabled", e.target.checked)} />
          Show the {name} card on the home page
        </label>
        <label className="check" style={{ marginTop: 6 }}>
          <input type="checkbox" checked={form.isLiveNow} onChange={(e) => set("isLiveNow", e.target.checked)} />
          We're live right now — show the red LIVE badge
        </label>
        <small className="subtle" style={{ display: "block", margin: "4px 0 14px 26px" }}>
          {isFacebook
            ? "If the Facebook page token is set up on the server, a live broadcast is detected and played automatically; this switch is for when it isn't."
            : "Untick it when the live ends. Instagram doesn't allow live streams to play on other websites, so the card opens Instagram."}
        </small>

        <div className="form-grid">
          <label className="field span-2">
            <span>Stream title</span>
            <input className="input" maxLength={120} value={form.title} onChange={(e) => set("title", e.target.value)} placeholder="e.g. Bridal Trousseau Live — Autumn Edit" />
          </label>
          <label className="field span-2">
            <span>When you go live</span>
            <input className="input" maxLength={80} value={form.scheduleLabel} onChange={(e) => set("scheduleLabel", e.target.value)} placeholder="e.g. Every Friday · 8:00 PM IST" />
          </label>
          <label className="field span-2">
            <span>Description</span>
            <textarea className="input" rows={3} maxLength={400} value={form.description} onChange={(e) => set("description", e.target.value)} />
          </label>
          <label className="field span-2">
            <span>{isFacebook ? "Facebook live / page link" : "Instagram profile or live link"}</span>
            <input
              className="input" type="url" maxLength={300} value={form.watchUrl}
              onChange={(e) => set("watchUrl", e.target.value)}
              placeholder={isFacebook ? "https://www.facebook.com/yourpage/live" : "https://www.instagram.com/yourhandle/live"}
            />
            <small>Where "Watch live" takes shoppers.</small>
          </label>
          {isFacebook ? (
            <label className="field span-2">
              <span>Facebook video that plays in the card</span>
              <input
                className="input" type="url" maxLength={300} value={form.videoUrl}
                onChange={(e) => set("videoUrl", e.target.value)}
                placeholder="https://www.facebook.com/yourpage/videos/1234567890"
              />
              <small>
                A public live or recorded video (Share → Copy link). Share links are changed to the video's full address
                when you save. Leave empty to show the cover picture.
              </small>
            </label>
          ) : null}
        </div>

        <div style={{ maxWidth: 260, marginTop: 6 }}>
          <ImageUpload label="Cover picture" small value={form.coverImageUrl} onChange={(url) => set("coverImageUrl", url)} />
        </div>

        <h3 className="section-title" style={{ marginTop: 18 }}>Recorded streams (up to 3)</h3>
        <div style={{ display: "grid", gap: 10 }}>
          {form.replays.map((r, i) => (
            <div key={i} style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr)", gap: 8, padding: 10, border: "1px solid var(--line)", borderRadius: 10 }}>
              <input className="input" maxLength={100} value={r.title} onChange={(e) => setReplay(i, "title", e.target.value)} placeholder={`Title ${i + 1}, e.g. Kanjivaram Weaving Special`} aria-label={`Recorded stream ${i + 1} title`} />
              <input className="input" type="url" maxLength={300} value={r.url} onChange={(e) => setReplay(i, "url", e.target.value)} placeholder="https:// link to the video" aria-label={`Recorded stream ${i + 1} link`} />
              <div style={{ gridColumn: "1 / -1", maxWidth: 200 }}>
                <ImageUpload label={`Picture ${i + 1} (optional)`} small value={r.image} onChange={(url) => setReplay(i, "image", url)} />
              </div>
            </div>
          ))}
        </div>

        <div className="btn-row" style={{ justifyContent: "space-between", marginTop: 16 }}>
          <span className="subtle">Last saved {formatDateTime(form.updatedAt)}</span>
          <button type="submit" className="btn primary" disabled={saving}>{saving ? "Saving…" : `Save ${name}`}</button>
        </div>
      </form>
    </Card>
  );
}

export default function LiveShoppingPage() {
  const { storeUrl } = useAuth();
  const [channels, setChannels] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    api("/live")
      .then((d) => !cancelled && setChannels(d.channels))
      .catch((e) => !cancelled && setError(e.message));
    return () => { cancelled = true; };
  }, []);

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Live Shopping</h1>
          <p>The Facebook Live and Instagram Live cards shown side by side on the home page.</p>
        </div>
        <a className="btn" href={`${storeUrl}/#live-shopping`} target="_blank" rel="noreferrer">View on store</a>
      </div>

      {error ? <div className="alert error">{error}</div> : null}
      {!channels && !error ? <div className="loading">Loading…</div> : null}

      {channels ? (
        <div className="grid-2" style={{ alignItems: "start" }}>
          {["facebook", "instagram"].map((platform) => {
            const channel = channels.find((c) => c.platform === platform);
            return channel ? (
              <ChannelForm
                key={platform}
                initial={channel}
                onSaved={(saved) => setChannels((list) => list.map((c) => (c.platform === platform ? saved : c)))}
              />
            ) : (
              <Card key={platform} title={NAMES[platform]} icon={Radio}>
                <div className="alert error">Missing — run <code>npm run db:migrate</code>.</div>
              </Card>
            );
          })}
        </div>
      ) : null}
    </>
  );
}

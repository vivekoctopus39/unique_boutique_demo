"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Boxes, KeyRound, Megaphone, Store, Truck } from "lucide-react";
import { api } from "../../../src/api.js";
import { useAuth } from "../../../src/auth.jsx";
import { formatDateTime, formatINR } from "../../../src/format.js";
import { Card, useToast } from "../../../src/components/ui.jsx";

function StoreSettingsForm() {
  const toast = useToast();
  const [form, setForm] = useState(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  useEffect(() => {
    let cancelled = false;
    api("/settings")
      .then((d) => !cancelled && setForm(d.settings))
      .catch((e) => !cancelled && setError(e.message));
    return () => {
      cancelled = true;
    };
  }, []);

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const { settings } = await api("/settings", { method: "PUT", body: form });
      setForm(settings);
      toast("Settings saved — the store uses them right away");
    } catch (e) {
      setError(e.message);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setSaving(false);
    }
  };

  if (!form) return error ? <div className="alert error">{error}</div> : <div className="loading">Loading settings…</div>;

  const threshold = Number(form.freeShippingThreshold) || 0;
  const fee = Number(form.shippingFee) || 0;

  return (
    <form onSubmit={save}>
      {error ? <div className="alert error" role="alert">{error}</div> : null}

      <Card title="Store details" icon={Store}>
        <p className="subtle" style={{ margin: "-6px 4px 14px" }}>
          Shown in the header, footer, mobile menu, order tracking page and WhatsApp buttons.
        </p>
        <div className="form-grid">
          <label className="field">
            <span>Phone *</span>
            <input className="input" required maxLength={25} value={form.phone} onChange={(e) => set("phone", e.target.value)} placeholder="+91 91634 74500" />
          </label>
          <label className="field">
            <span>WhatsApp number *</span>
            <input className="input" required maxLength={25} value={form.whatsapp} onChange={(e) => set("whatsapp", e.target.value)} placeholder="+91 91634 74500" />
            <small>Include the country code — used for "Enquire on WhatsApp".</small>
          </label>
          <label className="field">
            <span>Support email *</span>
            <input className="input" type="email" required maxLength={254} value={form.email} onChange={(e) => set("email", e.target.value)} />
          </label>
          <label className="field">
            <span>Address *</span>
            <input className="input" required maxLength={200} value={form.address} onChange={(e) => set("address", e.target.value)} />
          </label>
        </div>

        <h3 className="section-title" style={{ marginTop: 22 }}>Social links</h3>
        <div className="form-grid">
          <label className="field">
            <span>Instagram URL</span>
            <input className="input" type="url" maxLength={300} value={form.instagram} onChange={(e) => set("instagram", e.target.value)} placeholder="https://instagram.com/…" />
          </label>
          <label className="field">
            <span>Instagram handle</span>
            <input className="input" maxLength={40} value={form.instagramHandle} onChange={(e) => set("instagramHandle", e.target.value)} placeholder="@uniqueboutique" />
          </label>
          <label className="field">
            <span>Facebook URL</span>
            <input className="input" type="url" maxLength={300} value={form.facebook} onChange={(e) => set("facebook", e.target.value)} />
          </label>
          <label className="field">
            <span>Facebook Live URL</span>
            <input className="input" type="url" maxLength={300} value={form.facebookLive} onChange={(e) => set("facebookLive", e.target.value)} />
          </label>
          <p className="subtle span-2" style={{ margin: 0 }}>
            The Facebook video that plays on the website, and the Facebook &amp; Instagram live cards, are now set on
            the <Link className="link" href="/live-shopping">Live Shopping</Link> page.
          </p>
          <label className="field">
            <span>YouTube URL</span>
            <input className="input" type="url" maxLength={300} value={form.youtube} onChange={(e) => set("youtube", e.target.value)} />
          </label>
        </div>
      </Card>

      <div className="grid-2">
        <Card title="Shipping & delivery" icon={Truck}>
          <div className="form-grid">
            <label className="field">
              <span>Free shipping from (₹) *</span>
              <input className="input" type="number" min="0" step="1" required value={form.freeShippingThreshold} onChange={(e) => set("freeShippingThreshold", e.target.value)} />
            </label>
            <label className="field">
              <span>Shipping fee (₹) *</span>
              <input className="input" type="number" min="0" step="1" required value={form.shippingFee} onChange={(e) => set("shippingFee", e.target.value)} />
            </label>
            <label className="field span-2">
              <span>Delivery estimate (days) *</span>
              <input className="input" type="number" min="1" max="90" step="1" required value={form.deliveryDays} onChange={(e) => set("deliveryDays", e.target.value)} />
              <small>Sets the expected delivery date on new orders.</small>
            </label>
          </div>
          <p className="alert success" style={{ margin: "14px 0 0" }}>
            {fee === 0
              ? "Shipping is free on every order."
              : threshold === 0
                ? "Shipping is free on every order (threshold is ₹0)."
                : `Orders under ${formatINR(threshold)} pay ${formatINR(fee)} shipping; ${formatINR(threshold)} and above ship free.`}
          </p>
        </Card>

        <Card title="Inventory" icon={Boxes}>
          <label className="field">
            <span>Low-stock level *</span>
            <input className="input" type="number" min="0" max="1000" step="1" required value={form.lowStockThreshold} onChange={(e) => set("lowStockThreshold", e.target.value)} />
            <small>Sizes with this many units or fewer are flagged "Low" on the Inventory page.</small>
          </label>
        </Card>
      </div>

      <Card title="Top announcement bar" icon={Megaphone}>
        <p className="subtle" style={{ margin: "-6px 4px 14px" }}>
          The dark strip above the logo on every store page. The messages ticked below scroll across it
          like a marquee, and it pauses while a visitor points at it. The festival sale shown is the one ticked "Show in the top
          announcement bar" on <Link className="link" href="/festival-sales">Festival Sales</Link>; new arrivals are
          the newest products with "New arrival" ticked on the product form, and each one leaves the bar by itself a week after it was added.
        </p>
        <div className="form-grid">
          <label className="field">
            <span>Scroll time per message (seconds) *</span>
            <input
              className="input" type="number" min="1" max="10" step="0.5" required
              value={form.announceIntervalSeconds}
              onChange={(e) => set("announceIntervalSeconds", e.target.value)}
            />
            <small>The bar scrolls like a marquee. 5 is the default; higher is slower.</small>
          </label>
          <label className="field">
            <span>New arrivals to show *</span>
            <input
              className="input" type="number" min="1" max="12" step="1" required
              disabled={!form.announceShowNewArrivals}
              value={form.announceNewArrivalsCount}
              onChange={(e) => set("announceNewArrivalsCount", e.target.value)}
            />
          </label>
          <label className="check">
            <input type="checkbox" checked={form.announceShowSale} onChange={(e) => set("announceShowSale", e.target.checked)} />
            Festival sale (name, discount, countdown, "Shop the sale")
          </label>
          <label className="check">
            <input type="checkbox" checked={form.announceShowNewArrivals} onChange={(e) => set("announceShowNewArrivals", e.target.checked)} />
            New arrival products ("Shop now")
          </label>
          <label className="check span-2">
            <input type="checkbox" checked={form.announceShowPrebooking} onChange={(e) => set("announceShowPrebooking", e.target.checked)} />
            "Pre-booking available" (with the lowest booking amount; hidden when no pre-booking slots are left)
          </label>
          <label className="check span-2">
            <input type="checkbox" checked={form.announceShowShipping} onChange={(e) => set("announceShowShipping", e.target.checked)} />
            Free shipping message (uses "Free shipping from" below; hidden when shipping is always free)
          </label>
          <label className="field span-2">
            <span>Extra message</span>
            <input
              className="input" maxLength={140} value={form.announceMessage}
              onChange={(e) => set("announceMessage", e.target.value)}
              placeholder='Optional, e.g. "Custom stitching in 7 days — WhatsApp us your measurements"'
            />
          </label>
        </div>
      </Card>

      <div className="btn-row" style={{ justifyContent: "space-between", marginTop: 18 }}>
        <span className="subtle">Last saved {formatDateTime(form.updatedAt)}</span>
        <button type="submit" className="btn primary" disabled={saving}>{saving ? "Saving…" : "Save settings"}</button>
      </div>
    </form>
  );
}

function AccountForm() {
  const toast = useToast();
  const { admin, refresh } = useAuth();
  const [name, setName] = useState(admin?.name ?? "");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const save = async (event) => {
    event.preventDefault();
    setError("");
    if (newPassword && newPassword !== confirmPassword) {
      setError("The new passwords don't match.");
      return;
    }
    setSaving(true);
    try {
      const result = await api("/settings/account", { method: "PATCH", body: { name, currentPassword, newPassword } });
      toast(result.passwordChanged ? "Account updated and password changed" : "Account updated");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      refresh();
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card title="My account" icon={KeyRound}>
      <form onSubmit={save} style={{ display: "grid", gap: 14 }}>
        {error ? <div className="alert error" role="alert" style={{ margin: 0 }}>{error}</div> : null}
        <div className="form-grid">
          <label className="field">
            <span>Name *</span>
            <input className="input" required maxLength={100} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
          </label>
          <label className="field">
            <span>Email</span>
            <input className="input" value={admin?.email ?? ""} disabled />
            <small>Also your storefront login.</small>
          </label>
          <label className="field">
            <span>New password</span>
            <input className="input" type="password" minLength={8} maxLength={128} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} autoComplete="new-password" placeholder="Leave empty to keep" />
          </label>
          <label className="field">
            <span>Confirm new password</span>
            <input className="input" type="password" minLength={8} maxLength={128} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} autoComplete="new-password" disabled={!newPassword} />
          </label>
          <label className="field span-2">
            <span>Current password *</span>
            <input className="input" type="password" required value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} autoComplete="current-password" />
            <small>Required to save any change here.</small>
          </label>
        </div>
        <div className="btn-row" style={{ justifyContent: "flex-end" }}>
          <button type="submit" className="btn primary" disabled={saving}>{saving ? "Saving…" : "Update account"}</button>
        </div>
      </form>
    </Card>
  );
}

export default function Settings() {
  return (
    <>
      <div className="page-head">
        <div>
          <h1>Settings</h1>
          <p>Store-wide details and rules, plus your own admin account.</p>
        </div>
      </div>
      <StoreSettingsForm />
      <AccountForm />
    </>
  );
}

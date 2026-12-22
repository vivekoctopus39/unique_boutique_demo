"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CalendarClock, Clock3, Megaphone, Plus, ShoppingBag, StopCircle, Tag, Trash2 } from "lucide-react";
import { api } from "../../../src/api.js";
import { useAuth } from "../../../src/auth.jsx";
import { Card, Thumb, useToast } from "../../../src/components/ui.jsx";

const EMPTY_FORM = {
  festivalName: "", discountPercent: "", startsAt: "", endsAt: "", productIds: [],
  showOnHome: true, homeTagline: "",
};

/** The sale's promo in the band at the top of the storefront home page. */
function HomeHighlightControl({ sale, onSaved }) {
  const toast = useToast();
  const { storeUrl } = useAuth();
  const [showOnHome, setShowOnHome] = useState(sale.showOnHome);
  const [tagline, setTagline] = useState(sale.homeTagline);
  const [saving, setSaving] = useState(false);
  const dirty = showOnHome !== sale.showOnHome || tagline !== sale.homeTagline;

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      await api(`/festival-sales/${sale.id}`, {
        method: "PATCH",
        body: { action: "highlight", showOnHome, homeTagline: tagline },
      });
      toast(showOnHome ? `${sale.festivalName} is in the top announcement bar` : `${sale.festivalName} removed from the top announcement bar`);
      await onSaved();
    } catch (e) {
      toast(e.message, "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={save} style={{ marginTop: 14, padding: 14, border: "1px solid var(--line)", borderRadius: 10, background: "#fffaf6" }}>
      <div className="btn-row" style={{ justifyContent: "space-between", marginBottom: 10 }}>
        <strong><Megaphone size={15} style={{ verticalAlign: "-2px" }} /> Top announcement bar</strong>
        <a className="link" href={storeUrl} target="_blank" rel="noreferrer">View store</a>
      </div>
      <label className="check">
        <input type="checkbox" checked={showOnHome} onChange={(e) => setShowOnHome(e.target.checked)} />
        Show in the top announcement bar on every page (with a countdown and a "Shop the sale" link)
      </label>
      <div className="btn-row" style={{ marginTop: 10 }}>
        <input
          className="input"
          style={{ flex: 1, minWidth: 240 }}
          maxLength={160}
          value={tagline}
          disabled={!showOnHome}
          onChange={(e) => setTagline(e.target.value)}
          placeholder={`Promo line (optional), e.g. "Extra gift wrap on every order"`}
          aria-label="Top bar promo line"
        />
        <button type="submit" className="btn primary" disabled={!dirty || saving}>{saving ? "Saving…" : "Save"}</button>
      </div>
      <small className="subtle" style={{ display: "block", marginTop: 6 }}>
        When several sales are ticked, the live one ending soonest is shown; an upcoming sale shows a "starts in" countdown.
        Turn the whole sale message on or off, and set how fast the bar rotates, in Settings → Top announcement bar.
      </small>
    </form>
  );
}

const formatDateTime = (value) =>
  new Date(value).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });

const isOpen = (sale) => sale.status === "active" || sale.status === "upcoming";

function money(value) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(value);
}

function remaining(endsAt, now) {
  const ms = new Date(endsAt).getTime() - now;
  if (ms <= 0) return "Refreshing…";
  const days = Math.floor(ms / 86400000);
  const hours = Math.floor((ms % 86400000) / 3600000);
  const minutes = Math.floor((ms % 3600000) / 60000);
  const seconds = Math.floor((ms % 60000) / 1000);
  return `${days ? `${days}d ` : ""}${String(hours).padStart(2, "0")}h ${String(minutes).padStart(2, "0")}m ${String(seconds).padStart(2, "0")}s`;
}

function saleStatus(sale) {
  if (sale.status === "stopped") return { label: "Stopped", tone: "red" };
  if (sale.status === "ended") return { label: "Ended", tone: "grey" };
  if (sale.status === "upcoming") return { label: "Upcoming", tone: "blue" };
  return { label: "Live", tone: "green" };
}

export default function FestivalSalesPage() {
  const toast = useToast();
  const [sales, setSales] = useState([]);
  const [products, setProducts] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [productSearch, setProductSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [now, setNow] = useState(Date.now());
  const [addProduct, setAddProduct] = useState({});
  const [busyAction, setBusyAction] = useState("");

  const load = async () => {
    const [saleData, productData] = await Promise.all([
      api("/festival-sales"),
      api("/festival-sales/products"),
    ]);
    setSales(saleData.sales ?? []);
    setProducts(productData.products ?? []);
  };

  useEffect(() => {
    let cancelled = false;
    Promise.all([api("/festival-sales"), api("/festival-sales/products")])
      .then(([saleData, productData]) => {
        if (cancelled) return;
        setSales(saleData.sales ?? []);
        setProducts(productData.products ?? []);
        setError("");
      })
      .catch((e) => !cancelled && setError(e.message))
      .finally(() => !cancelled && setLoading(false));
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Reload when the next sale starts or ends, so its status and product locks update.
  useEffect(() => {
    const boundaries = sales
      .filter(isOpen)
      .map((s) => new Date(s.status === "upcoming" ? s.startsAt : s.endsAt).getTime());
    if (boundaries.length === 0) return;
    const wait = Math.min(Math.max(1000, Math.min(...boundaries) - Date.now() + 1000), 2 ** 31 - 1);
    const timer = setTimeout(() => {
      Promise.all([api("/festival-sales"), api("/festival-sales/products")])
        .then(([saleData, productData]) => {
          setSales(saleData.sales ?? []);
          setProducts(productData.products ?? []);
        })
        .catch(() => {});
    }, wait);
    return () => clearTimeout(timer);
  }, [sales]);

  const selectableProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    return products.filter((p) => !p.inActiveSale && (!q || `${p.title} ${p.id} ${p.category}`.toLowerCase().includes(q)));
  }, [products, productSearch]);

  const selectedProducts = products.filter((p) => form.productIds.includes(p.id));
  const minSaleDate = (() => {
    const date = new Date(Date.now() + 60000);
    return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  })();
  const setField = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  const toggleProduct = (id) => setForm((current) => ({
    ...current,
    productIds: current.productIds.includes(id)
      ? current.productIds.filter((item) => item !== id)
      : [...current.productIds, id],
  }));

  const createSale = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      await api("/festival-sales", {
        method: "POST",
        body: {
          festivalName: form.festivalName,
          discountPercent: Number(form.discountPercent),
          startsAt: form.startsAt ? new Date(form.startsAt).toISOString() : null,
          endsAt: new Date(form.endsAt).toISOString(),
          productIds: form.productIds,
          showOnHome: form.showOnHome,
          homeTagline: form.homeTagline,
        },
      });
      toast(`${form.festivalName} created`);
      setForm(EMPTY_FORM);
      setProductSearch("");
      await load();
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const stopSale = async (sale) => {
    const question = sale.status === "upcoming"
      ? `Cancel ${sale.festivalName}? It will not start.`
      : `Stop ${sale.festivalName}? Its festival discount ends immediately.`;
    if (!window.confirm(question)) return;
    setBusyAction(`stop-${sale.id}`);
    try {
      await api(`/festival-sales/${sale.id}`, { method: "PATCH", body: { action: "stop" } });
      toast(`${sale.festivalName} stopped`);
      await load();
    } catch (e) {
      toast(e.message, "error");
    } finally {
      setBusyAction("");
    }
  };

  const addToSale = async (sale) => {
    const productId = addProduct[sale.id];
    if (!productId) return;
    setBusyAction(`add-${sale.id}`);
    try {
      await api(`/festival-sales/${sale.id}/products`, { method: "POST", body: { productId } });
      toast("Product added to festival sale");
      setAddProduct((current) => ({ ...current, [sale.id]: "" }));
      await load();
    } catch (e) {
      toast(e.message, "error");
    } finally {
      setBusyAction("");
    }
  };

  const removeFromSale = async (sale, product) => {
    if (!window.confirm(`Remove ${product.title} from ${sale.festivalName}?`)) return;
    setBusyAction(`remove-${sale.id}-${product.id}`);
    try {
      await api(`/festival-sales/${sale.id}/products`, { method: "DELETE", body: { productId: product.id } });
      toast(`${product.title} removed from sale`);
      await load();
    } catch (e) {
      toast(e.message, "error");
    } finally {
      setBusyAction("");
    }
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Festival Sales</h1>
          <p>Create limited-time festival discounts and choose which products are included.</p>
        </div>
        <Link className="btn" href="/products/new?returnTo=%2Ffestival-sales"><Plus size={16} /> Add new product</Link>
      </div>

      {error ? <div className="alert error" role="alert">{error}</div> : null}

      <Card title="Create festival sale" icon={Tag}>
        <form onSubmit={createSale}>
          <div className="form-grid">
            <label className="field">
              <span>Festival name *</span>
              <input className="input" required minLength={2} maxLength={120} value={form.festivalName} onChange={(e) => setField("festivalName", e.target.value)} placeholder="e.g. Durga Puja Sale" />
            </label>
            <label className="field">
              <span>Discount rate (%) *</span>
              <input className="input" required type="number" min="0.01" max="100" step="0.01" value={form.discountPercent} onChange={(e) => setField("discountPercent", e.target.value)} placeholder="e.g. 20" />
            </label>
            <label className="field">
              <span>Sale starts at</span>
              <input className="input" type="datetime-local" min={minSaleDate} value={form.startsAt} onChange={(e) => setField("startsAt", e.target.value)} />
              <small>Leave empty to start the sale as soon as you create it.</small>
            </label>
            <label className="field">
              <span>Sale ends at *</span>
              <input className="input" required type="datetime-local" min={form.startsAt || minSaleDate} value={form.endsAt} onChange={(e) => setField("endsAt", e.target.value)} />
              <small>The discount switches off automatically at this time.</small>
            </label>
            <label className="check span-2">
              <input type="checkbox" checked={form.showOnHome} onChange={(e) => setField("showOnHome", e.target.checked)} />
              Show in the top announcement bar on every page (with a countdown and a "Shop the sale" link)
            </label>
            {form.showOnHome ? (
              <label className="field span-2">
                <span>Top bar promo line</span>
                <input className="input" maxLength={160} value={form.homeTagline} onChange={(e) => setField("homeTagline", e.target.value)} placeholder={`Optional, e.g. "Extra gift wrap on every order"`} />
                <small>Shown after the discount on wider screens. Leave empty for just the name, discount and countdown.</small>
              </label>
            ) : null}
          </div>

          <div style={{ marginTop: 20 }}>
            <div className="card-head" style={{ padding: 0 }}>
              <h2><ShoppingBag size={19} /> Select available products *</h2>
              <span className="pill blue">{form.productIds.length} selected</span>
            </div>
            <div className="toolbar" style={{ padding: 0 }}>
              <label className="search">
                <input className="input" type="search" value={productSearch} onChange={(e) => setProductSearch(e.target.value)} placeholder="Search product name, ID or category…" />
              </label>
              <span className="subtle">Products already in a live or upcoming festival sale are not listed.</span>
            </div>
            <div style={{ maxHeight: 300, overflowY: "auto", border: "1px solid var(--line)", borderRadius: 10, background: "#fff" }}>
              {loading ? <div className="empty">Loading products…</div> : selectableProducts.length === 0 ? (
                <div className="empty">No available products found. You can add a new product using the button above.</div>
              ) : selectableProducts.map((product) => (
                <label key={product.id} className="check" style={{ padding: "10px 14px", borderBottom: "1px solid #f1e8df", alignItems: "center" }}>
                  <input type="checkbox" checked={form.productIds.includes(product.id)} onChange={() => toggleProduct(product.id)} />
                  <Thumb src={product.image} alt={product.title} />
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <strong style={{ display: "block" }}>{product.title}</strong>
                    <small className="muted">{product.id} · {product.category}</small>
                  </span>
                  <strong>{money(product.price)}</strong>
                </label>
              ))}
            </div>
            {selectedProducts.length > 0 ? (
              <p className="subtle" style={{ margin: "8px 0 0" }}>
                Example discounted price: {selectedProducts.slice(0, 3).map((p) => `${p.title}: ${money(p.price * (1 - Number(form.discountPercent || 0) / 100))}`).join(" · ")}
              </p>
            ) : null}
          </div>
          <div className="btn-row" style={{ justifyContent: "flex-end", marginTop: 18 }}>
            <button type="button" className="btn" disabled={saving} onClick={() => { setForm(EMPTY_FORM); setError(""); }}>Reset</button>
            <button type="submit" className="btn primary" disabled={saving || loading || form.productIds.length === 0}>
              <Plus size={16} /> {saving ? "Creating sale…" : "Create festival sale"}
            </button>
          </div>
        </form>
      </Card>

      <div style={{ marginTop: 22 }}>
        <div className="page-head" style={{ marginBottom: 12 }}>
          <div>
            <h2 style={{ fontFamily: "var(--serif)", fontSize: 30 }}>Your festival sales</h2>
            <p>Monitor the countdown, manage products or stop a live sale.</p>
          </div>
        </div>
        {loading ? <Card><div className="empty">Loading festival sales…</div></Card> : sales.length === 0 ? (
          <Card><div className="empty">No festival sales created yet.</div></Card>
        ) : (
          <div style={{ display: "grid", gap: 16 }}>
            {sales.map((sale) => {
              const status = saleStatus(sale);
              const open = isOpen(sale);
              const assignedIds = new Set(sale.products.map((p) => p.id));
              const options = products.filter((p) => !p.inActiveSale && !assignedIds.has(p.id));
              return (
                <Card key={sale.id}>
                  <div className="card-head" style={{ alignItems: "flex-start" }}>
                    <div>
                      <div className="btn-row" style={{ marginBottom: 5 }}>
                        <h2 style={{ fontSize: 22 }}>{sale.festivalName}</h2>
                        <span className={`pill ${status.tone}`}>{status.label}</span>
                      </div>
                      <p className="muted" style={{ margin: 0 }}>
                        {sale.discountPercent}% discount · {sale.products.length} product{sale.products.length === 1 ? "" : "s"}
                        {open && sale.showOnHome ? <> · <span className="pill blue">In top bar</span></> : null}
                      </p>
                    </div>
                    {open ? (
                      <button type="button" className="btn danger" disabled={busyAction === `stop-${sale.id}`} onClick={() => stopSale(sale)}>
                        <StopCircle size={16} />{" "}
                        {busyAction === `stop-${sale.id}`
                          ? "Stopping…"
                          : sale.status === "upcoming" ? "Cancel sale" : "Stop sale"}
                      </button>
                    ) : null}
                  </div>

                  <div className="stats" style={{ gridTemplateColumns: "repeat(3, minmax(0, 1fr))", marginBottom: 16 }}>
                    <div className="stat">
                      <span>
                        <Clock3 size={13} style={{ verticalAlign: "-2px" }} />{" "}
                        {sale.status === "upcoming" ? "Starts in" : sale.status === "active" ? "Ends in" : "Status"}
                      </span>
                      <strong style={{ fontSize: 20, color: sale.status === "active" ? "var(--green)" : "var(--ink-muted)" }}>
                        {sale.status === "upcoming"
                          ? remaining(sale.startsAt, now)
                          : sale.status === "active"
                            ? remaining(sale.endsAt, now)
                            : status.label}
                      </strong>
                    </div>
                    <div className="stat">
                      <span><CalendarClock size={13} style={{ verticalAlign: "-2px" }} /> Sale starts</span>
                      <strong style={{ fontSize: 16 }}>{formatDateTime(sale.startsAt)}</strong>
                    </div>
                    <div className="stat">
                      <span><CalendarClock size={13} style={{ verticalAlign: "-2px" }} /> {sale.status === "stopped" ? "Stopped" : "Sale ends"}</span>
                      <strong style={{ fontSize: 16 }}>{formatDateTime(sale.status === "stopped" ? sale.stoppedAt : sale.endsAt)}</strong>
                    </div>
                  </div>

                  <div className="table-wrap">
                    <table>
                      <thead><tr><th>Product</th><th>Actual price</th><th>Festival price</th>{open ? <th className="right">Action</th> : null}</tr></thead>
                      <tbody>
                        {sale.products.map((product) => (
                          <tr key={product.id}>
                            <td><div className="cell-product"><Thumb src={product.image} alt={product.title} /><span><strong>{product.title}</strong><small className="subtle" style={{ display: "block" }}>{product.id}</small></span></div></td>
                            <td>{money(product.basePrice)}</td>
                            <td><strong style={{ color: "var(--green)" }}>{money(product.salePrice)}</strong><small className="subtle" style={{ display: "block" }}>{sale.discountPercent}% off actual selling price</small></td>
                            {open ? <td className="right"><button type="button" className="btn small danger" title="Remove product" disabled={busyAction === `remove-${sale.id}-${product.id}`} onClick={() => removeFromSale(sale, product)}><Trash2 size={14} /> Remove</button></td> : null}
                          </tr>
                        ))}
                        {sale.products.length === 0 ? <tr><td colSpan={open ? 4 : 3} className="empty">No products in this sale.</td></tr> : null}
                      </tbody>
                    </table>
                  </div>

                  {open ? (
                    <div className="btn-row" style={{ marginTop: 14 }}>
                      <select className="input" style={{ maxWidth: 360 }} value={addProduct[sale.id] ?? ""} onChange={(e) => setAddProduct((current) => ({ ...current, [sale.id]: e.target.value }))}>
                        <option value="">Choose a product to add…</option>
                        {options.map((product) => <option key={product.id} value={product.id}>{product.title} — {money(product.price)}</option>)}
                      </select>
                      <button type="button" className="btn" disabled={!addProduct[sale.id] || busyAction === `add-${sale.id}`} onClick={() => addToSale(sale)}><Plus size={15} /> Add product</button>
                      {options.length === 0 ? <span className="subtle">No additional available products. Create one in Products to add it here.</span> : null}
                    </div>
                  ) : null}

                  {open ? (
                    <HomeHighlightControl
                      key={`${sale.id}:${sale.showOnHome}:${sale.homeTagline}`}
                      sale={sale}
                      onSaved={load}
                    />
                  ) : null}
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}

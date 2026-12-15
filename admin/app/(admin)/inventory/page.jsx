"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Boxes, Check } from "lucide-react";
import { api, qs } from "../../../src/api.js";
import { CATEGORY_LABEL } from "../../../src/format.js";
import { Card, SearchInput, Thumb, useDebounced, useToast } from "../../../src/components/ui.jsx";

const FILTERS = [
  { value: "", label: "All sizes" },
  { value: "low", label: "Low stock" },
  { value: "out", label: "Out of stock" },
  { value: "mto", label: "Made to order" },
];

function StockCell({ item, onSaved }) {
  const toast = useToast();
  const original = item.stockQty === null ? "" : String(item.stockQty);
  const [value, setValue] = useState(original);
  const [saving, setSaving] = useState(false);
  const dirty = value !== original;

  const save = async () => {
    setSaving(true);
    try {
      await api("/inventory", {
        method: "PATCH",
        body: { productId: item.productId, size: item.size, stockQty: value === "" ? null : Number(value) },
      });
      toast(`Stock updated: ${item.title} (${item.size})`);
      onSaved();
    } catch (e) {
      toast(e.message, "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="btn-row" onSubmit={(e) => { e.preventDefault(); if (dirty) save(); }}>
      <input
        className="input stock-input"
        type="number"
        min="0"
        step="1"
        value={value}
        placeholder="∞"
        aria-label={`Stock for ${item.title} size ${item.size}`}
        onChange={(e) => setValue(e.target.value)}
      />
      {dirty ? (
        <button type="submit" className="btn small primary" disabled={saving} aria-label="Save stock">
          <Check size={14} /> Save
        </button>
      ) : null}
    </form>
  );
}

export default function InventoryPage() {
  const [search, setSearch] = useState("");
  const q = useDebounced(search);
  const [filter, setFilter] = useState("");
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    api(`/inventory${qs({ q, filter })}`)
      .then((d) => { if (cancelled) return; setData(d); setError(""); })
      .catch((e) => !cancelled && setError(e.message));
    return () => { cancelled = true; };
  }, [q, filter, reloadKey]);

  const threshold = data?.lowStockThreshold ?? 3;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Inventory</h1>
          <p>Stock per size. Orders reduce it automatically; cancelled orders put it back.</p>
        </div>
      </div>

      {data ? (
        <div className="stats">
          <div className="stat"><span>Units in stock</span><strong>{data.summary.units}</strong></div>
          <div className="stat"><span>Low stock (≤ {threshold})</span><strong style={{ color: "var(--amber)" }}>{data.summary.low}</strong></div>
          <div className="stat"><span>Out of stock</span><strong style={{ color: "var(--red)" }}>{data.summary.out}</strong></div>
          <div className="stat"><span>Made to order</span><strong>{data.summary.mto}</strong></div>
        </div>
      ) : null}

      <Card title="Stock levels" icon={Boxes}>
        <div className="toolbar">
          <SearchInput value={search} onChange={setSearch} placeholder="Search product title or ID" />
          <div className="tabs">
            {FILTERS.map((f) => (
              <button key={f.value || "all"} type="button" className={`tab ${filter === f.value ? "active" : ""}`} onClick={() => setFilter(f.value)}>
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {error ? <div className="alert error">{error}</div> : null}

        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Product</th><th>Category</th><th>Size</th><th>Status</th><th>Stock</th></tr>
            </thead>
            <tbody>
              {!data ? (
                <tr><td colSpan={5} className="empty">Loading…</td></tr>
              ) : data.items.length === 0 ? (
                <tr><td colSpan={5} className="empty">Nothing here.</td></tr>
              ) : (
                data.items.map((item) => {
                  const out = item.stockQty === 0;
                  const low = item.stockQty !== null && item.stockQty > 0 && item.stockQty <= threshold;
                  return (
                    <tr key={`${item.productId}-${item.size}`} className={out ? "stock-out" : low ? "stock-low" : ""}>
                      <td>
                        <div className="cell-product">
                          <Thumb src={item.image} alt={item.title} />
                          <div>
                            <Link className="link" style={{ color: "inherit" }} href={`/products/${item.productId}`}>{item.title}</Link>
                            <div className="subtle mono">{item.productId}{item.isPublished ? "" : " · hidden"}</div>
                          </div>
                        </div>
                      </td>
                      <td>{CATEGORY_LABEL[item.category]}</td>
                      <td>{item.size}</td>
                      <td>
                        {item.stockQty === null ? <span className="pill grey">Made to order</span>
                          : out ? <span className="pill red">Out of stock</span>
                          : low ? <span className="pill amber">Low</span>
                          : <span className="pill green">In stock</span>}
                      </td>
                      <td>
                        <StockCell key={`${item.stockQty}`} item={item} onSaved={() => setReloadKey((k) => k + 1)} />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}

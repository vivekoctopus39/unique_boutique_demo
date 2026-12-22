"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Boxes, Check } from "lucide-react";
import { api, qs } from "../../../src/api.js";
import { CATEGORY_LABEL, formatINR } from "../../../src/format.js";
import { Card, SearchInput, Thumb, useDebounced, useToast } from "../../../src/components/ui.jsx";

const FILTERS = [
  { value: "", label: "All products" },
  { value: "low", label: "Low stock" },
  { value: "out", label: "Out of stock" },
  { value: "mto", label: "Made to order" },
];

/** "out" | "low" | "mto" | "in" for one size. */
function stockState(stockQty, threshold) {
  if (stockQty === null) return "mto";
  if (stockQty === 0) return "out";
  if (stockQty <= threshold) return "low";
  return "in";
}

function availabilityText(stockQty, threshold) {
  switch (stockState(stockQty, threshold)) {
    case "mto": return "Made to order";
    case "out": return "Out of stock";
    case "low": return `Only ${stockQty} left`;
    default: return `${stockQty} in stock`;
  }
}

function StatusPill({ stockQty, threshold }) {
  switch (stockState(stockQty, threshold)) {
    case "mto": return <span className="pill grey">Made to order</span>;
    case "out": return <span className="pill red">Out of stock</span>;
    case "low": return <span className="pill amber">Low</span>;
    default: return <span className="pill green">In stock</span>;
  }
}

/** Groups the API's one-row-per-size list into products, keeping the API's order. */
function groupByProduct(items) {
  const products = new Map();
  for (const item of items) {
    let product = products.get(item.productId);
    if (!product) {
      product = {
        productId: item.productId,
        title: item.title,
        category: item.category,
        image: item.image,
        isPublished: item.isPublished,
        sizes: [],
      };
      products.set(item.productId, product);
    }
    product.sizes.push({ size: item.size, stockQty: item.stockQty, price: item.price });
  }
  return [...products.values()];
}

function StockCell({ product, variant, onSaved }) {
  const toast = useToast();
  const original = variant.stockQty === null ? "" : String(variant.stockQty);
  const [value, setValue] = useState(original);
  const [saving, setSaving] = useState(false);
  const dirty = value !== original;

  const save = async () => {
    setSaving(true);
    try {
      await api("/inventory", {
        method: "PATCH",
        body: { productId: product.productId, size: variant.size, stockQty: value === "" ? null : Number(value) },
      });
      toast(`Stock updated: ${product.title} (${variant.size})`);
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
        title="Leave empty for made to order"
        aria-label={`Stock for ${product.title} size ${variant.size}`}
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

function ProductRow({ product, filter, threshold, onSaved }) {
  // Open on the size the current filter is about, so "Low stock" shows a low size first.
  const defaultSize = useMemo(() => {
    const match = filter ? product.sizes.find((s) => stockState(s.stockQty, threshold) === filter) : null;
    return (match ?? product.sizes[0]).size;
  }, [product, filter, threshold]);
  const [selected, setSelected] = useState(defaultSize);
  const variant = product.sizes.find((s) => s.size === selected) ?? product.sizes[0];

  const tracked = product.sizes.filter((s) => s.stockQty !== null);
  const units = tracked.reduce((sum, s) => sum + s.stockQty, 0);
  const available = product.sizes.filter((s) => s.stockQty !== 0).length;
  const worst = product.sizes.some((s) => s.stockQty === 0) ? "out"
    : product.sizes.some((s) => stockState(s.stockQty, threshold) === "low") ? "low" : "";

  return (
    <tr className={worst === "out" ? "stock-out" : worst === "low" ? "stock-low" : ""}>
      <td>
        <div className="cell-product">
          <Thumb src={product.image} alt={product.title} />
          <div>
            <Link className="link" style={{ color: "inherit" }} href={`/products/${product.productId}`}>{product.title}</Link>
            <div className="subtle mono">{product.productId}{product.isPublished ? "" : " · hidden"}</div>
          </div>
        </div>
      </td>
      <td>{CATEGORY_LABEL[product.category]}</td>
      <td>
        <select
          className="input"
          style={{ minWidth: 190 }}
          value={variant.size}
          onChange={(e) => setSelected(e.target.value)}
          aria-label={`Size of ${product.title}`}
        >
          {product.sizes.map((s) => (
            <option key={s.size} value={s.size}>
              {s.size} — {availabilityText(s.stockQty, threshold)}
            </option>
          ))}
        </select>
        <div className="subtle" style={{ marginTop: 4 }}>
          {available} of {product.sizes.length} {product.sizes.length === 1 ? "size" : "sizes"} available
          {tracked.length ? ` · ${units} units` : ""}
        </div>
      </td>
      <td className="muted" style={{ whiteSpace: "nowrap" }}>{formatINR(variant.price)}</td>
      <td><StatusPill stockQty={variant.stockQty} threshold={threshold} /></td>
      <td>
        <StockCell
          key={`${variant.size}:${variant.stockQty}`}
          product={product}
          variant={variant}
          onSaved={onSaved}
        />
      </td>
    </tr>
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
  const products = useMemo(() => (data ? groupByProduct(data.items) : []), [data]);

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Inventory</h1>
          <p>Pick a size to see and change its stock. Orders reduce it automatically; cancelled orders put it back.</p>
        </div>
      </div>

      {data ? (
        <div className="stats">
          <div className="stat"><span>Units in stock</span><strong>{data.summary.units}</strong></div>
          <div className="stat"><span>Low stock sizes (≤ {threshold})</span><strong style={{ color: "var(--amber)" }}>{data.summary.low}</strong></div>
          <div className="stat"><span>Out of stock sizes</span><strong style={{ color: "var(--red)" }}>{data.summary.out}</strong></div>
          <div className="stat"><span>Made to order sizes</span><strong>{data.summary.mto}</strong></div>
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
              <tr><th>Product</th><th>Category</th><th>Size &amp; availability</th><th>Price</th><th>Status</th><th>Stock</th></tr>
            </thead>
            <tbody>
              {!data ? (
                <tr><td colSpan={6} className="empty">Loading…</td></tr>
              ) : products.length === 0 ? (
                <tr><td colSpan={6} className="empty">Nothing here.</td></tr>
              ) : (
                products.map((product) => (
                  <ProductRow
                    // Re-open on the filter's size when the filter changes.
                    key={`${product.productId}:${filter}`}
                    product={product}
                    filter={filter}
                    threshold={threshold}
                    onSaved={() => setReloadKey((k) => k + 1)}
                  />
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}

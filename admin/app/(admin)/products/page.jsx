"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { Plus, ShoppingBag } from "lucide-react";
import { api, qs } from "../../../src/api.js";
import { CATEGORY_LABEL, formatINR } from "../../../src/format.js";
import { Card, ConfirmDialog, Pager, SearchInput, Thumb, useDebounced, useToast } from "../../../src/components/ui.jsx";

function ProductsContent() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const toast = useToast();
  const urlQ = params.get("q") ?? "";
  const [search, setSearch] = useState(urlQ);
  const q = useDebounced(search);
  const category = params.get("category") ?? "";
  const status = params.get("status") ?? "";
  const page = Number(params.get("page")) || 1;
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [confirm, setConfirm] = useState(null);
  const [busy, setBusy] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const load = () => setReloadKey((k) => k + 1);

  const setParam = useCallback(
    (key, value) => {
      const next = new URLSearchParams(params.toString());
      if (value) next.set(key, value);
      else next.delete(key);
      if (key !== "page") next.delete("page");
      router.replace(`${pathname}?${next.toString()}`);
    },
    [params, pathname, router],
  );

  const [lastUrlQ, setLastUrlQ] = useState(urlQ);
  if (urlQ !== lastUrlQ) {
    setLastUrlQ(urlQ);
    setSearch(urlQ);
  }

  const onSearch = (value) => {
    setSearch(value);
    if (page > 1) setParam("page", "");
  };

  useEffect(() => {
    let cancelled = false;
    api(`/products${qs({ q, category, status, page })}`)
      .then((d) => { if (cancelled) return; setData(d); setError(""); })
      .catch((e) => !cancelled && setError(e.message));
    return () => { cancelled = true; };
  }, [q, category, status, page, reloadKey]);

  const togglePublished = async (product) => {
    try {
      await api(`/products/${product.id}`, { method: "PATCH", body: { isPublished: !product.isPublished } });
      toast(product.isPublished ? "Hidden from the store" : "Published to the store");
      load();
    } catch (e) {
      toast(e.message, "error");
    }
  };

  const toggleTailorFit = async (product) => {
    try {
      await api(`/products/${product.id}`, { method: "PATCH", body: { offersTailorFit: !product.offersTailorFit } });
      toast(product.offersTailorFit ? `Custom Tailor-Fit off for ${product.title}` : `Custom Tailor-Fit on for ${product.title}`);
      load();
    } catch (e) {
      toast(e.message, "error");
    }
  };

  const remove = async () => {
    setBusy(true);
    try {
      const result = await api(`/products/${confirm.id}`, { method: "DELETE" });
      toast(result.deleted ? "Product deleted" : "Product has orders, so it was unpublished instead");
      setConfirm(null);
      load();
    } catch (e) {
      toast(e.message, "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Products</h1>
          <p>Everything listed here is what customers see on the storefront.</p>
        </div>
        <Link href="/products/new" className="btn primary"><Plus size={16} /> Add Product</Link>
      </div>

      <Card title="All products" icon={ShoppingBag}>
        <div className="toolbar">
          <SearchInput value={search} onChange={onSearch} placeholder="Search by title, ID, fabric or colour" />
          <select className="input" style={{ width: 200 }} value={category} onChange={(e) => setParam("category", e.target.value)} aria-label="Category">
            <option value="">All categories</option>
            {Object.entries(CATEGORY_LABEL).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
          <select className="input" style={{ width: 160 }} value={status} onChange={(e) => setParam("status", e.target.value)} aria-label="Status">
            <option value="">Any status</option>
            <option value="published">Published</option>
            <option value="draft">Hidden</option>
          </select>
        </div>

        {error ? <div className="alert error">{error}</div> : null}

        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Sold</th><th>Store</th><th title="Offer Custom Tailor-Fit in the store pop-up">Tailor-Fit</th><th className="right">Actions</th></tr>
            </thead>
            <tbody>
              {!data ? (
                <tr><td colSpan={8} className="empty">Loading…</td></tr>
              ) : data.products.length === 0 ? (
                <tr><td colSpan={8} className="empty">No products match. <Link className="link" href="/products/new">Add one</Link></td></tr>
              ) : (
                data.products.map((p) => (
                  <tr key={p.id} className="clickable" onClick={() => router.push(`/products/${p.id}`)}>
                    <td>
                      <div className="cell-product">
                        <Thumb src={p.image} alt={p.title} />
                        <div>
                          <div style={{ fontWeight: 600 }}>{p.title}</div>
                          <div className="subtle mono">{p.id}{p.badge ? ` · ${p.badge}` : ""}</div>
                        </div>
                      </div>
                    </td>
                    <td>{CATEGORY_LABEL[p.category]}</td>
                    <td>
                      <strong>{formatINR(p.price)}</strong>
                      {p.mrp ? <div className="subtle"><s>{formatINR(p.mrp)}</s></div> : null}
                    </td>
                    <td>
                      {p.madeToOrder && !p.stock ? (
                        <span className="pill grey">Made to order</span>
                      ) : p.stock === 0 ? (
                        <span className="pill red">Out of stock</span>
                      ) : (
                        <span className={p.stock <= 3 ? "pill amber" : ""}>{p.stock} units</span>
                      )}
                    </td>
                    <td>{p.sold}</td>
                    <td onClick={(e) => e.stopPropagation()}>
                      <label className="check" style={{ padding: 0 }}>
                        <input type="checkbox" checked={p.isPublished} onChange={() => togglePublished(p)} />
                        <span className={`pill ${p.isPublished ? "green" : "grey"}`}>{p.isPublished ? "Live" : "Hidden"}</span>
                      </label>
                    </td>
                    <td onClick={(e) => e.stopPropagation()}>
                      <label className="check" style={{ padding: 0 }} title="Offer Custom Tailor-Fit in the store pop-up">
                        <input
                          type="checkbox"
                          checked={Boolean(p.offersTailorFit)}
                          onChange={() => toggleTailorFit(p)}
                          aria-label={`Offer Custom Tailor-Fit for ${p.title}`}
                        />
                        <span className={`pill ${p.offersTailorFit ? "blue" : "grey"}`}>{p.offersTailorFit ? "On" : "Off"}</span>
                      </label>
                    </td>
                    <td className="right" onClick={(e) => e.stopPropagation()}>
                      <div className="btn-row" style={{ justifyContent: "flex-end" }}>
                        <Link className="btn small" href={`/products/${p.id}`}>Edit</Link>
                        <button type="button" className="btn small danger" onClick={() => setConfirm(p)}>Delete</button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {data ? <Pager page={data.page} size={data.size} total={data.total} onPage={(n) => setParam("page", String(n))} /> : null}
      </Card>

      {confirm ? (
        <ConfirmDialog
          title="Delete product?"
          message={`"${confirm.title}" will be removed from the store. If it already appears in customer orders it will be hidden instead, so order history stays intact.`}
          confirmLabel="Delete"
          danger
          busy={busy}
          onConfirm={remove}
          onCancel={() => setConfirm(null)}
        />
      ) : null}
    </>
  );
}

export default function ProductsPage() {
  return <Suspense><ProductsContent /></Suspense>;
}

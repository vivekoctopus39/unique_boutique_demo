"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { ShoppingCart } from "lucide-react";
import { api, qs } from "../../../src/api.js";
import { STATUS_META, formatDate, formatINR, paymentLabel } from "../../../src/format.js";
import { Card, Pager, SearchInput, StatusPill, useDebounced } from "../../../src/components/ui.jsx";

const TABS = ["", "pending_payment", "prebooking", "confirmed", "packed", "shipped", "out_for_delivery", "delivered", "cancelled"];

function OrdersContent() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const status = params.get("status") ?? "";
  const page = Number(params.get("page")) || 1;
  const [search, setSearch] = useState("");
  const q = useDebounced(search);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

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

  useEffect(() => {
    let cancelled = false;
    api(`/orders${qs({ status, q, page })}`)
      .then((d) => { if (cancelled) return; setData(d); setError(""); })
      .catch((e) => !cancelled && setError(e.message));
    return () => { cancelled = true; };
  }, [status, q, page]);

  const totalAll = data ? Object.values(data.counts).reduce((a, b) => a + b, 0) : 0;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Orders</h1>
          <p>Update an order's status and the customer sees it on their tracking page.</p>
        </div>
      </div>

      <Card title="All orders" icon={ShoppingCart}>
        <div className="toolbar">
          <div className="tabs" role="tablist">
            {TABS.map((t) => (
              <button key={t || "all"} type="button" role="tab" aria-selected={status === t} className={`tab ${status === t ? "active" : ""}`} onClick={() => setParam("status", t)}>
                {t === "prebooking" ? "Pre-bookings" : t ? STATUS_META[t].label : "All"}
                <b>{data ? (t === "prebooking" ? data.prebookings : t ? data.counts[t] ?? 0 : totalAll) : ""}</b>
              </button>
            ))}
          </div>
        </div>
        <div className="toolbar">
          <SearchInput
            value={search}
            onChange={(v) => {
              setSearch(v);
              if (page > 1) setParam("page", "");
            }}
            placeholder="Search order ID, customer name, email or phone"
          />
        </div>

        {error ? <div className="alert error">{error}</div> : null}

        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Order ID</th><th>Customer</th><th>Date</th><th>Items</th><th>Amount</th><th>Status</th><th>Action</th></tr>
            </thead>
            <tbody>
              {!data ? (
                <tr><td colSpan={7} className="empty">Loading…</td></tr>
              ) : data.orders.length === 0 ? (
                <tr><td colSpan={7} className="empty">No orders found.</td></tr>
              ) : (
                data.orders.map((o) => (
                  <tr key={o.id} className="clickable" onClick={() => router.push(`/orders/${o.id}`)}>
                    <td className="mono">#{o.id}</td>
                    <td>
                      {o.customer}
                      <div className="subtle">{o.email}</div>
                    </td>
                    <td>{formatDate(o.placedAt)}</td>
                    <td>{o.itemCount}</td>
                    <td>
                      {formatINR(o.total)}
                      <div className="subtle">{paymentLabel(o.paymentMethod, o.paymentStatus)}</div>
                      {o.balanceDue ? <div className="subtle">Balance {formatINR(o.balanceDue)}</div> : null}
                    </td>
                    <td><StatusPill status={o.status} /></td>
                    <td><button type="button" className="btn small">View</button></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {data ? <Pager page={data.page} size={data.size} total={data.total} onPage={(n) => setParam("page", String(n))} /> : null}
      </Card>
    </>
  );
}

export default function OrdersPage() {
  return <Suspense><OrdersContent /></Suspense>;
}

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight, CalendarDays, ExternalLink, LayoutGrid, Mail, Package, ShoppingBag, ShoppingCart, Star, Users, Zap,
} from "lucide-react";
import { api } from "../../src/api.js";
import { useAuth } from "../../src/auth.jsx";
import { formatDate, formatINR, userCode } from "../../src/format.js";
import { ActivePill, Card, StatusPill, Thumb } from "../../src/components/ui.jsx";

const QUICK_ACTIONS = [
  { label: "Add Product", to: "/products/new", icon: Package, tone: "amber" },
  { label: "Manage Categories", to: "/categories", icon: LayoutGrid, tone: "violet" },
  { label: "View Orders", to: "/orders", icon: ShoppingBag, tone: "green" },
  { label: "Manage Users", to: "/customers", icon: Users, tone: "blue" },
  { label: "View Exhibitions", to: "/exhibitions", icon: CalendarDays, tone: "gold" },
  { label: "Newsletter", to: "/newsletter", icon: Mail, tone: "rose" },
];

export default function Dashboard() {
  const router = useRouter();
  const { storeUrl } = useAuth();
  const [days, setDays] = useState(30);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    api(`/dashboard?days=${days}`)
      .then((d) => !cancelled && setData(d))
      .catch((e) => !cancelled && setError(e.message));
    return () => { cancelled = true; };
  }, [days]);

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Dashboard</h1>
          <p>Welcome back! Here's what's happening with your boutique.</p>
        </div>
        <div className="btn-row">
          <a className="btn" href={storeUrl} target="_blank" rel="noreferrer">
            <ExternalLink size={18} aria-hidden="true" /> View Website
          </a>
          <label className="btn" style={{ gap: 10 }}>
            <CalendarDays size={18} aria-hidden="true" />
            <select
              value={days}
              onChange={(e) => setDays(Number(e.target.value))}
              aria-label="Period"
              style={{ border: 0, background: "transparent", outline: "none", cursor: "pointer", fontWeight: 600 }}
            >
              <option value={7}>Last 7 days</option>
              <option value={30}>Last 30 days</option>
              <option value={90}>Last 90 days</option>
              <option value={365}>Last 12 months</option>
            </select>
          </label>
        </div>
      </div>

      {error ? <div className="alert error">{error}</div> : null}
      {!data && !error ? <div className="loading">Loading dashboard…</div> : null}

      {data ? (
        <>
          <div className="stats">
            <div className="stat"><span>Revenue</span><strong>{formatINR(data.stats.revenue)}</strong></div>
            <div className="stat"><span>Orders</span><strong>{data.stats.orders}</strong></div>
            <div className="stat"><span>Awaiting processing</span><strong>{data.pendingOrders}</strong></div>
            <div className="stat">
              <span>Newsletter subscribers</span>
              <strong>
                {data.subscribers.active}
                {data.subscribers.recent ? <small className="subtle" style={{ marginLeft: 8, fontWeight: 500 }}>+{data.subscribers.recent} new</small> : null}
              </strong>
            </div>
          </div>

          <Card
            title="Top Products"
            icon={Star}
            action={<Link className="link" href="/products">View All Products <ArrowRight size={14} /></Link>}
          >
            <div className="products-row">
              {data.topProducts.map((p) => (
                <Link key={p.id} href={`/products/${p.id}`} className="product-tile">
                  <div className="thumb">
                    <Thumb src={p.image} alt={p.title} className="" />
                    {p.badge ? <span className={`badge ${p.badge.replace(/\s+/g, "-")}`}>{p.badge}</span> : null}
                  </div>
                  <div className="body">
                    <h3>{p.title}</h3>
                    <div className="price">
                      {formatINR(p.price)}
                      {p.mrp ? <s>{formatINR(p.mrp)}</s> : null}
                    </div>
                    <div className="sold"><ShoppingCart size={14} /> {p.sold} sold</div>
                  </div>
                </Link>
              ))}
            </div>
          </Card>

          <Card title="Quick Actions" icon={Zap}>
            <div className="actions">
              {QUICK_ACTIONS.map(({ label, to, icon: Icon, tone, soon }) => (
                <Link
                  key={label}
                  href={to ?? "#"}
                  className={`action tone-${tone} ${soon ? "disabled" : ""}`}
                  aria-disabled={soon || undefined}
                  title={soon ? "Coming soon" : undefined}
                >
                  <span className="ico"><Icon size={20} /></span>
                  {label}
                  <ArrowRight size={16} />
                </Link>
              ))}
            </div>
          </Card>

          <div className="grid-2">
            <Card
              title="Recent Orders"
              icon={ShoppingCart}
              action={<Link className="link" href="/orders">View All Orders <ArrowRight size={14} /></Link>}
            >
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr><th>Order ID</th><th>Customer</th><th>Date</th><th>Amount</th><th>Status</th><th>Action</th></tr>
                  </thead>
                  <tbody>
                    {data.recentOrders.length === 0 ? (
                      <tr><td colSpan={6} className="empty">No orders yet.</td></tr>
                    ) : (
                      data.recentOrders.map((o) => (
                        <tr key={o.id}>
                          <td className="mono">#{o.id}</td>
                          <td>{o.customer}</td>
                          <td>{formatDate(o.placedAt)}</td>
                          <td>{formatINR(o.total)}</td>
                          <td><StatusPill status={o.status} /></td>
                          <td><button type="button" className="btn small" onClick={() => router.push(`/orders/${o.id}`)}>View</button></td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </Card>

            <Card
              title="Users Management"
              icon={Users}
              action={<Link className="link" href="/customers">View All Users <ArrowRight size={14} /></Link>}
            >
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr><th>ID</th><th>Name</th><th>Email</th><th>Phone</th><th>Status</th><th /></tr>
                  </thead>
                  <tbody>
                    {data.recentCustomers.map((c) => (
                      <tr key={c.id}>
                        <td className="mono">{userCode(c.id)}</td>
                        <td>{c.name}{c.role === "admin" ? <span className="subtle"> · admin</span> : null}</td>
                        <td className="muted">{c.email}</td>
                        <td className="muted">{c.phone ?? "—"}</td>
                        <td><ActivePill active={c.isActive} /></td>
                        <td><button type="button" className="btn small" onClick={() => router.push(`/customers/${c.id}`)}>View</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>
        </>
      ) : null}
    </>
  );
}

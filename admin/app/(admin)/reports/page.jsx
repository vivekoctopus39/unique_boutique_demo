"use client";

import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import {
  ArrowDownRight, ArrowUpRight, BarChart3, Download, MapPin, Minus, PieChart, ShoppingBag, Table2, Trophy, Users,
} from "lucide-react";
import { api, qs } from "../../../src/api.js";
import { CATEGORY_LABEL, STATUS_META, formatDate, formatINR } from "../../../src/format.js";
import { Card, Thumb } from "../../../src/components/ui.jsx";

const TZ = "Asia/Kolkata";
const todayIST = () => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date());
const addDays = (iso, n) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

const PRESETS = [
  { id: "7d", label: "7 days", range: (t) => [addDays(t, -6), t] },
  { id: "30d", label: "30 days", range: (t) => [addDays(t, -29), t] },
  { id: "90d", label: "90 days", range: (t) => [addDays(t, -89), t] },
  { id: "month", label: "This month", range: (t) => [`${t.slice(0, 8)}01`, t] },
  { id: "year", label: "This year", range: (t) => [`${t.slice(0, 5)}01-01`, t] },
  { id: "12m", label: "12 months", range: (t) => [addDays(t, -364), t] },
];

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTHS_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function bucketShort(iso, grain) {
  const [y, m, d] = iso.split("-").map(Number);
  if (grain === "month") return `${MONTHS[m - 1]} ${String(y).slice(2)}`;
  return `${d} ${MONTHS[m - 1]}`;
}
function bucketLong(iso, grain) {
  const [y, m, d] = iso.split("-").map(Number);
  if (grain === "month") return `${MONTHS_LONG[m - 1]} ${y}`;
  if (grain === "week") return `Week of ${d} ${MONTHS[m - 1]} ${y}`;
  return `${WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]}, ${d} ${MONTHS[m - 1]} ${y}`;
}
const plural = (n, word) => `${n.toLocaleString("en-IN")} ${word}${n === 1 ? "" : "s"}`;
const dayLabel = (iso) => { const [y, m, d] = iso.split("-").map(Number); return `${d} ${MONTHS[m - 1]} ${y}`; };

function inrShort(n) {
  const trim = (v) => (v >= 10 ? Math.round(v) : Math.round(v * 10) / 10);
  if (n >= 1e7) return `₹${trim(n / 1e7)}Cr`;
  if (n >= 1e5) return `₹${trim(n / 1e5)}L`;
  if (n >= 1e3) return `₹${trim(n / 1e3)}K`;
  return `₹${Math.round(n)}`;
}

function niceScale(max) {
  if (max <= 0) return { top: 1000, ticks: [0, 250, 500, 750, 1000] };
  const rough = max / 4;
  const pow = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((s) => s * pow).find((s) => s >= rough);
  return { top: step * 4, ticks: [0, 1, 2, 3, 4].map((i) => i * step) };
}

function Delta({ now, before, periodLabel, invert = false }) {
  if (!before && !now) return <small className="delta">No change vs {periodLabel}</small>;
  if (!before) return <small className="delta"><ArrowUpRight size={13} aria-hidden="true" /> New vs {periodLabel}</small>;
  const pct = Math.round(((now - before) / before) * 100);
  const Icon = pct > 0 ? ArrowUpRight : pct < 0 ? ArrowDownRight : Minus;
  const good = invert ? pct < 0 : pct > 0;
  const tone = pct === 0 ? "" : good ? "up" : "down";
  return (
    <small className={`delta ${tone}`}>
      <Icon size={13} aria-hidden="true" />
      {pct > 0 ? "+" : ""}{pct}% vs {periodLabel}
    </small>
  );
}

function Kpis({ summary, previous, periodLabel }) {
  const tiles = [
    { label: "Revenue", value: formatINR(summary.revenue), now: summary.revenue, before: previous.revenue },
    { label: "Orders", value: summary.orders.toLocaleString("en-IN"), now: summary.orders, before: previous.orders },
    { label: "Average order", value: formatINR(summary.averageOrder), now: summary.averageOrder, before: previous.averageOrder },
    { label: "Items sold", value: summary.items.toLocaleString("en-IN"), now: summary.items, before: previous.items },
    { label: "Customers who bought", value: summary.buyers.toLocaleString("en-IN"), now: summary.buyers, before: previous.buyers },
    { label: "New sign-ups", value: summary.newCustomers.toLocaleString("en-IN"), now: summary.newCustomers, before: previous.newCustomers },
    { label: "Shipping collected", value: formatINR(summary.shipping), now: summary.shipping, before: previous.shipping },
    { label: "Cancelled orders", value: summary.cancelled.toLocaleString("en-IN"), now: summary.cancelled, before: previous.cancelled, invert: true },
  ];
  return (
    <div className="stats report-stats">
      {tiles.map((t) => (
        <div className="stat" key={t.label}>
          <span>{t.label}</span>
          <strong>{t.value}</strong>
          <Delta now={t.now} before={t.before} periodLabel={periodLabel} invert={t.invert} />
        </div>
      ))}
    </div>
  );
}

const PAD = { top: 16, right: 8, bottom: 30, left: 56 };
const HEIGHT = 280;

function columnPath(x, y, w, h) {
  if (h <= 0) return "";
  const r = Math.min(4, h, w / 2);
  return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`;
}

function RevenueChart({ series, grain }) {
  const wrapRef = useRef(null);
  const [width, setWidth] = useState(800);
  const [active, setActive] = useState(null);

  useLayoutEffect(() => {
    const el = wrapRef.current;
    if (!el) return undefined;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(320, Math.floor(entry.contentRect.width))));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const max = Math.max(0, ...series.map((s) => s.revenue));
  const { top, ticks } = niceScale(max);
  const plotW = width - PAD.left - PAD.right;
  const plotH = HEIGHT - PAD.top - PAD.bottom;
  const band = plotW / Math.max(1, series.length);
  const barW = Math.max(2, Math.min(24, band - 2));
  const y = (v) => PAD.top + plotH - (v / top) * plotH;
  const labelEvery = Math.max(1, Math.ceil(series.length / Math.floor(plotW / 64)));
  const point = active === null ? null : series[active];
  const tipLeft = active === null ? 0 : PAD.left + band * active + band / 2;

  return (
    <div className="viz" ref={wrapRef} onMouseLeave={() => setActive(null)}>
      <svg width={width} height={HEIGHT} role="img" aria-label={`Revenue by ${grain}. Use the table button for exact values.`}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={PAD.left} x2={width - PAD.right} y1={y(t)} y2={y(t)} className={t === 0 ? "viz-baseline" : "viz-grid"} />
            <text x={PAD.left - 8} y={y(t)} dy="0.32em" textAnchor="end" className="viz-tick">{inrShort(t)}</text>
          </g>
        ))}
        {series.map((s, i) => {
          const x = PAD.left + band * i + (band - barW) / 2;
          const h = plotH - (y(s.revenue) - PAD.top);
          return (
            <g key={s.bucket}>
              {i === active ? <rect x={PAD.left + band * i} y={PAD.top} width={band} height={plotH} className="viz-hover-band" /> : null}
              <path d={columnPath(x, y(s.revenue), barW, h)} className="viz-bar" />
              {i % labelEvery === 0 ? (
                <text x={PAD.left + band * i + band / 2} y={HEIGHT - 10} textAnchor="middle" className="viz-tick">
                  {bucketShort(s.bucket, grain)}
                </text>
              ) : null}
              <rect
                x={PAD.left + band * i} y={PAD.top} width={band} height={plotH} fill="transparent"
                tabIndex={0} role="graphics-symbol"
                aria-label={`${bucketLong(s.bucket, grain)}: ${formatINR(s.revenue)} from ${s.orders} orders`}
                onMouseEnter={() => setActive(i)} onFocus={() => setActive(i)} onBlur={() => setActive(null)}
              />
            </g>
          );
        })}
      </svg>
      {point ? (
        <div className="viz-tooltip" style={{ left: Math.min(Math.max(tipLeft, 90), width - 90), top: Math.max(0, y(point.revenue) - 12) }} role="status">
          <div className="viz-tooltip-title">{bucketLong(point.bucket, grain)}</div>
          <div className="viz-tooltip-row"><span className="viz-key" />Revenue <b>{formatINR(point.revenue)}</b></div>
          <div className="viz-tooltip-row"><span className="viz-key blank" />Orders <b>{point.orders}</b></div>
        </div>
      ) : null}
    </div>
  );
}

function SeriesTable({ series, grain }) {
  return (
    <div className="table-wrap" style={{ maxHeight: 320, overflowY: "auto" }}>
      <table>
        <thead><tr><th>{grain === "day" ? "Day" : grain === "week" ? "Week" : "Month"}</th><th className="right">Orders</th><th className="right">Revenue</th></tr></thead>
        <tbody>
          {series.map((s) => (<tr key={s.bucket}><td>{bucketLong(s.bucket, grain)}</td><td className="right">{s.orders}</td><td className="right">{formatINR(s.revenue)}</td></tr>))}
        </tbody>
      </table>
    </div>
  );
}

function BarList({ rows, empty }) {
  if (rows.length === 0) return <p className="empty" style={{ padding: "24px 8px" }}>{empty}</p>;
  const max = Math.max(...rows.map((r) => r.value), 1);
  const total = rows.reduce((sum, r) => sum + r.value, 0) || 1;
  return (
    <ul className="barlist">
      {rows.map((r) => (
        <li key={r.key}>
          <div className="barlist-label">
            <span>{r.label}</span>
            <span className="barlist-value"><b>{r.display}</b>{r.note ? <small> · {r.note}</small> : <small> · {Math.round((r.value / total) * 100)}%</small>}</span>
          </div>
          <div className="barlist-track" title={`${r.label}: ${r.display}`}><div className="barlist-fill" style={{ width: `${Math.max(1.5, (r.value / max) * 100)}%` }} /></div>
        </li>
      ))}
    </ul>
  );
}

function ReportsContent() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const today = todayIST();
  const presetId = params.get("range") ?? (params.get("from") ? "custom" : "30d");
  const preset = PRESETS.find((p) => p.id === presetId);
  const [from, to] = preset ? preset.range(today) : [params.get("from") ?? addDays(today, -29), params.get("to") ?? today];
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [showTable, setShowTable] = useState(false);

  useEffect(() => {
    let cancelled = false;
    api(`/reports${qs({ from, to })}`)
      .then((d) => { if (cancelled) return; setData(d); setError(""); })
      .catch((e) => !cancelled && setError(e.message));
    return () => { cancelled = true; };
  }, [from, to]);

  const choosePreset = (id) => {
    const next = new URLSearchParams();
    if (id !== "30d") next.set("range", id);
    router.replace(`${pathname}?${next.toString()}`);
  };
  const setCustom = (nextFrom, nextTo) => {
    if (!nextFrom || !nextTo) return;
    const [f, t2] = nextFrom > nextTo ? [nextTo, nextFrom] : [nextFrom, nextTo];
    router.replace(`${pathname}?${new URLSearchParams({ from: f, to: t2 }).toString()}`);
  };

  const periodLabel = preset && preset.id.endsWith("d") ? `previous ${preset.label}` : "previous period";
  const loading = !data || data.range.from !== from || data.range.to !== to;

  const statusRows = useMemo(() => {
    if (!data) return [];
    return Object.keys(STATUS_META)
      .map((status) => data.statuses.find((s) => s.status === status) ?? { status, orders: 0, value: 0 })
      .filter((s) => s.orders > 0)
      .map((s) => ({ key: s.status, label: STATUS_META[s.status].label, value: s.orders, display: plural(s.orders, "order"), note: formatINR(s.value) }));
  }, [data]);

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Reports</h1>
          <p>Sales, products and customers for any period. Cancelled orders are left out of revenue.</p>
        </div>
        <a className="btn primary" href={`/api/reports/orders.csv${qs({ from, to })}`} download>
          <Download size={16} /> Export orders CSV
        </a>
      </div>

      <div className="report-filters">
        <div className="tabs" role="tablist" aria-label="Date range">
          {PRESETS.map((p) => (
            <button key={p.id} type="button" role="tab" aria-selected={presetId === p.id} className={`tab ${presetId === p.id ? "active" : ""}`} onClick={() => choosePreset(p.id)}>
              {p.label}
            </button>
          ))}
        </div>
        <div className="report-dates">
          <label>
            <span className="sr-only">From</span>
            <input className="input" type="date" value={from} max={today} onChange={(e) => setCustom(e.target.value, to)} aria-label="From date" />
          </label>
          <span className="muted">to</span>
          <label>
            <span className="sr-only">To</span>
            <input className="input" type="date" value={to} max={today} onChange={(e) => setCustom(from, e.target.value)} aria-label="To date" />
          </label>
        </div>
      </div>

      {error ? <div className="alert error">{error}</div> : null}

      {!data ? (
        <div className="loading">Loading reports…</div>
      ) : (
        <div className={loading ? "report-body is-loading" : "report-body"} aria-busy={loading}>
          <p className="subtle report-range">
            {dayLabel(data.range.from)} – {dayLabel(data.range.to)} · {data.range.days} days · compared with {dayLabel(data.range.previous.from)} – {dayLabel(data.range.previous.to)}
          </p>
          <Kpis summary={data.summary} previous={data.previous} periodLabel={periodLabel} />
          <Card
            title={`Revenue by ${data.range.grain}`}
            icon={BarChart3}
            action={
              <button type="button" className="btn small" onClick={() => setShowTable((v) => !v)} aria-pressed={showTable}>
                {showTable ? <><BarChart3 size={14} /> Chart</> : <><Table2 size={14} /> Table</>}
              </button>
            }
          >
            {data.summary.orders === 0 ? (
              <p className="empty">No orders in this period yet.</p>
            ) : showTable ? (
              <SeriesTable series={data.series} grain={data.range.grain} />
            ) : (
              <RevenueChart series={data.series} grain={data.range.grain} />
            )}
          </Card>

          <div className="grid-3">
            <Card title="Sales by category" icon={PieChart}>
              <BarList empty="No sales in this period." rows={data.categories.map((c) => ({ key: c.category, label: CATEGORY_LABEL[c.category] ?? "Removed products", value: c.revenue, display: formatINR(c.revenue) }))} />
            </Card>
            <Card title="Orders by status" icon={ShoppingBag}>
              <BarList empty="No orders in this period." rows={statusRows} />
            </Card>
            <Card title="Top states" icon={MapPin}>
              <BarList empty="No sales in this period." rows={data.states.map((s) => ({ key: s.state, label: s.state, value: s.revenue, display: formatINR(s.revenue), note: plural(s.orders, "order") }))} />
            </Card>
          </div>

          <div className="grid-2">
            <Card title="Best-selling products" icon={Trophy}>
              <div className="table-wrap">
                <table>
                  <thead><tr><th>#</th><th>Product</th><th className="right">Units</th><th className="right">Revenue</th></tr></thead>
                  <tbody>
                    {data.topProducts.length === 0 ? (
                      <tr><td colSpan={4} className="empty">No sales in this period.</td></tr>
                    ) : data.topProducts.map((p, i) => (
                      <tr key={p.id}>
                        <td className="muted">{i + 1}</td>
                        <td>
                          <div className="cell-product">
                            <Thumb src={p.image} alt={p.title} />
                            <div>
                              {p.exists ? <Link href={`/products/${p.id}`} className="link">{p.title}</Link> : <span>{p.title}</span>}
                              <div className="subtle">{CATEGORY_LABEL[p.category] ?? "Removed"}</div>
                            </div>
                          </div>
                        </td>
                        <td className="right">{p.units}</td>
                        <td className="right">{formatINR(p.revenue)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>

            <Card title="Top customers" icon={Users}>
              <div className="table-wrap">
                <table>
                  <thead><tr><th>#</th><th>Customer</th><th className="right">Orders</th><th className="right">Spent</th></tr></thead>
                  <tbody>
                    {data.topCustomers.length === 0 ? (
                      <tr><td colSpan={4} className="empty">No customers bought in this period.</td></tr>
                    ) : data.topCustomers.map((c, i) => (
                      <tr key={c.id}>
                        <td className="muted">{i + 1}</td>
                        <td>
                          <Link href={`/customers/${c.id}`} className="link">{c.name}</Link>
                          <div className="subtle">Last order {formatDate(c.lastOrder)}</div>
                        </td>
                        <td className="right">{c.orders}</td>
                        <td className="right">{formatINR(c.spent)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>
        </div>
      )}
    </>
  );
}

export default function ReportsPage() {
  return <Suspense><ReportsContent /></Suspense>;
}

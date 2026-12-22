"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, MessageSquareWarning, Ruler, X } from "lucide-react";
import { api, qs } from "../../../src/api.js";
import { formatDateTime, formatINR } from "../../../src/format.js";
import { Card, SearchInput, Thumb, useDebounced, useToast } from "../../../src/components/ui.jsx";
import { MEASUREMENT_LABELS, UNIT_LABEL } from "../../../lib/tailor-fit.js";

const TABS = [
  { value: "pending", label: "To review" },
  { value: "changes_requested", label: "Waiting on customer" },
  { value: "approved", label: "Approved" },
  { value: "ordered", label: "Ordered" },
  { value: "rejected", label: "Rejected" },
  { value: "", label: "All" },
];

const PILL = {
  pending: { label: "To review", tone: "amber" },
  changes_requested: { label: "Changes requested", tone: "blue" },
  approved: { label: "Approved", tone: "green" },
  ordered: { label: "Ordered", tone: "grey" },
  rejected: { label: "Rejected", tone: "red" },
  cancelled: { label: "Cancelled by customer", tone: "grey" },
};

const REVIEWABLE = ["pending", "changes_requested", "approved"];

function Review({ request, onDone }) {
  const toast = useToast();
  const [price, setPrice] = useState(String(request.approvedPrice ?? request.basePrice));
  const [note, setNote] = useState(request.adminNote ?? "");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  const act = async (action) => {
    setBusy(action);
    setError("");
    try {
      await api(`/tailor-fit/${request.id}`, { method: "PATCH", body: { action, price: Number(price), note } });
      toast(
        action === "approve" ? `${request.reference} approved at ${formatINR(Number(price))}`
          : action === "reject" ? `${request.reference} rejected`
          : `Asked the customer to correct ${request.reference}`,
      );
      onDone();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy("");
    }
  };

  return (
    <div style={{ marginTop: 14, padding: 14, border: "1px solid var(--line)", borderRadius: 10, background: "#fffaf6" }}>
      {error ? <div className="alert error">{error}</div> : null}
      <div className="form-grid">
        <label className="field">
          <span>Final price (₹) *</span>
          <input className="input" type="number" min="1" step="1" value={price} onChange={(e) => setPrice(e.target.value)} />
          <small>Product price {formatINR(request.basePrice)}. Add any stitching / alteration charge.</small>
        </label>
        <label className="field">
          <span>Note to the customer</span>
          <textarea className="input" rows={3} maxLength={600} value={note} onChange={(e) => setNote(e.target.value)}
            placeholder="Required when asking for changes or rejecting, e.g. “Please re-check your bust measurement — 52 in looks high for a 26 in waist.”" />
          <small>Shown on the customer's Track Order page. We don't email or SMS it — call or WhatsApp them if it's urgent.</small>
        </label>
      </div>
      <div className="btn-row" style={{ justifyContent: "flex-end", marginTop: 10 }}>
        <button type="button" className="btn danger" disabled={Boolean(busy)} onClick={() => act("reject")}><X size={15} /> {busy === "reject" ? "Rejecting…" : "Reject"}</button>
        <button type="button" className="btn" disabled={Boolean(busy)} onClick={() => act("request_changes")}><MessageSquareWarning size={15} /> {busy === "request_changes" ? "Sending…" : "Request changes"}</button>
        <button type="button" className="btn primary" disabled={Boolean(busy)} onClick={() => act("approve")}><Check size={15} /> {busy === "approve" ? "Approving…" : request.status === "approved" ? "Update approval" : "Approve"}</button>
      </div>
    </div>
  );
}

function RequestCard({ request, onDone }) {
  const pill = PILL[request.status];
  const m = request.measurements;
  const d = request.delivery;
  return (
    <Card>
      <div className="card-head" style={{ alignItems: "flex-start", padding: 0, marginBottom: 12 }}>
        <div className="cell-product">
          <Thumb src={request.productImage} alt={request.productTitle} />
          <div>
            <div className="btn-row" style={{ gap: 8 }}>
              <strong className="mono">{request.reference}</strong>
              <span className={`pill ${pill.tone}`}>{pill.label}</span>
            </div>
            <div style={{ fontWeight: 600 }}>
              {request.productId ? <Link className="link" style={{ color: "inherit" }} href={`/products/${request.productId}`}>{request.productTitle}</Link> : request.productTitle}
            </div>
            <div className="subtle">
              Sent {formatDateTime(request.createdAt)} · product price {formatINR(request.basePrice)}
              {request.approvedPrice !== null ? ` · approved ${formatINR(request.approvedPrice)}` : ""}
              {request.orderReference ? <> · order <Link className="link" href={`/orders/${request.orderReference}`}>#{request.orderReference}</Link></> : null}
            </div>
          </div>
        </div>
      </div>

      <div className="grid-2" style={{ gap: 16 }}>
        <div>
          <h3 className="section-title" style={{ marginTop: 0 }}>Measurements ({UNIT_LABEL[request.unit]})</h3>
          <table>
            <tbody>
              {Object.entries(MEASUREMENT_LABELS).filter(([key]) => m[key] !== undefined).map(([key, label]) => (
                <tr key={key}><td className="muted">{label}</td><td style={{ fontWeight: 600 }}>{m[key]} {UNIT_LABEL[request.unit]}</td></tr>
              ))}
            </tbody>
          </table>
          {request.instructions ? (
            <>
              <h3 className="section-title">Instructions</h3>
              <p style={{ whiteSpace: "pre-line", margin: 0 }}>{request.instructions}</p>
            </>
          ) : null}
        </div>
        <div>
          <h3 className="section-title" style={{ marginTop: 0 }}>Contact &amp; delivery</h3>
          <p style={{ margin: 0, lineHeight: 1.6 }}>
            <strong>{request.contact.name}</strong><br />
            <a className="link" href={`tel:${request.contact.phone}`}>{request.contact.phone}</a> · <a className="link" href={`mailto:${request.contact.email}`}>{request.contact.email}</a><br />
            {d.line1}{d.line2 ? `, ${d.line2}` : ""}<br />
            {d.landmark ? <>Landmark: {d.landmark}<br /></> : null}
            {d.city}, {d.state} {d.postalCode}
          </p>
          {request.customerAccount ? (
            <p className="subtle" style={{ marginTop: 8 }}>
              Account: <Link className="link" href={`/customers/${request.customerId}`}>{request.customerAccount.name}</Link> ({request.customerAccount.email})
            </p>
          ) : null}
          {request.adminNote && !REVIEWABLE.includes(request.status) ? (
            <p className="subtle" style={{ marginTop: 8 }}>Note sent: {request.adminNote}</p>
          ) : null}
        </div>
      </div>

      {REVIEWABLE.includes(request.status) ? <Review request={request} onDone={onDone} /> : null}
    </Card>
  );
}

export default function TailorFitPage() {
  const [tab, setTab] = useState("pending");
  const [search, setSearch] = useState("");
  const q = useDebounced(search);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    api(`/tailor-fit${qs({ status: tab, q })}`)
      .then((d) => { if (cancelled) return; setData(d); setError(""); })
      .catch((e) => !cancelled && setError(e.message));
    return () => { cancelled = true; };
  }, [tab, q, reloadKey]);

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Tailor-Fit Requests</h1>
          <p>Customers' custom measurements. Approve with a final price, ask for corrections, or reject. Approved customers can then check out from their Track Order page.</p>
        </div>
      </div>

      <Card title="Requests" icon={Ruler}>
        <div className="toolbar">
          <SearchInput value={search} onChange={setSearch} placeholder="Search reference, name, phone or product" />
          <div className="tabs" role="tablist">
            {TABS.map((t) => (
              <button key={t.value || "all"} type="button" role="tab" aria-selected={tab === t.value} className={`tab ${tab === t.value ? "active" : ""}`} onClick={() => setTab(t.value)}>
                {t.label}
                <b>{data ? (data.counts[t.value || "all"] ?? 0) : ""}</b>
              </button>
            ))}
          </div>
        </div>
        {error ? <div className="alert error">{error}</div> : null}
        {!data ? <div className="empty">Loading…</div> : data.requests.length === 0 ? <div className="empty">Nothing here.</div> : null}
      </Card>

      <div style={{ display: "grid", gap: 16, marginTop: 16 }}>
        {data?.requests.map((r) => (
          <RequestCard key={`${r.id}:${r.updatedAt}`} request={r} onDone={() => setReloadKey((k) => k + 1)} />
        ))}
      </div>
    </>
  );
}

"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CalendarClock, CalendarDays, CreditCard, MapPin, Package, Truck, User } from "lucide-react";
import { api } from "../../../../src/api.js";
import { useAuth } from "../../../../src/auth.jsx";
import { PAYMENT_META, STATUS_META, formatDate, formatDateTime, formatINR } from "../../../../src/format.js";
import { Card, ConfirmDialog, StatusPill, Thumb, useToast } from "../../../../src/components/ui.jsx";
import { MEASUREMENT_LABELS, UNIT_LABEL } from "../../../../lib/tailor-fit.js";

const FLOW = ["confirmed", "packed", "shipped", "out_for_delivery", "delivered"];

const STAGE_LABEL = { booked: "Booked", in_production: "In production", ready: "Ready" };
const NEXT_STAGE = { booked: "in_production", in_production: "ready" };

/** Production progress of a pre-booking, and the balance link to send once it is ready. */
function PrebookingCard({ order, onChanged }) {
  const toast = useToast();
  const { storeUrl } = useAuth();
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const { stage, advance, balance, promisedDelivery } = order.prebooking;
  const next = NEXT_STAGE[stage];
  const open = order.status === "confirmed";
  const balanceDue = order.payment.status === "advance_paid";
  const payLink = `${storeUrl}/track-order?orderId=${encodeURIComponent(order.id)}`;

  const advanceStage = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      await api(`/orders/${encodeURIComponent(order.id)}/production`, { method: "PATCH", body: { stage: next, note } });
      toast(next === "ready" ? "Marked as ready" : "Marked as in production");
      setNote("");
      onChanged();
    } catch (e) {
      toast(e.message, "error");
    } finally {
      setSaving(false);
    }
  };

  const copyLink = () =>
    navigator.clipboard.writeText(payLink).then(
      () => toast("Payment link copied"),
      () => toast("Couldn't copy the link", "error"),
    );

  // wa.me needs the country code; store numbers may be plain 10-digit Indian mobiles.
  const digits = order.contact.phone.replace(/\D/g, "");
  const whatsapp = `https://wa.me/${digits.length === 10 ? `91${digits}` : digits}?text=${encodeURIComponent(
    `Hello ${order.contact.name}, your pre-booked piece (order ${order.id}) is ready. Please log in and pay the balance of ${formatINR(balance)} here so we can ship it: ${payLink}`,
  )}`;

  return (
    <Card title="Pre-booking" icon={CalendarClock}>
      <dl className="dl">
        <dt>Production</dt><dd>{STAGE_LABEL[stage]}</dd>
        {promisedDelivery ? (<><dt>Promised</dt><dd>{promisedDelivery}</dd></>) : null}
        <dt>Advance</dt><dd>{formatINR(advance)}</dd>
        <dt>Balance</dt><dd>{formatINR(balance)}{balance ? (balanceDue ? " · not paid yet" : order.payment.status === "paid" ? " · paid" : "") : ""}</dd>
      </dl>
      {open && next ? (
        <form onSubmit={advanceStage} style={{ display: "grid", gap: 12, marginTop: 12 }}>
          <label className="field">
            <span>Note for customer (optional)</span>
            <textarea className="input" value={note} maxLength={300} placeholder="Shown on the tracking timeline" onChange={(e) => setNote(e.target.value)} />
          </label>
          <button type="submit" className="btn primary" disabled={saving}>
            {saving ? "Saving…" : next === "ready" ? (balanceDue ? "Mark as ready and ask for balance" : "Mark as ready") : "Start production"}
          </button>
        </form>
      ) : null}
      {open && stage === "ready" && balanceDue ? (
        <div style={{ display: "grid", gap: 10, marginTop: 12 }}>
          <p className="muted" style={{ margin: 0 }}>The customer can now pay the balance on Track Order. Send them the link:</p>
          <a className="btn primary" href={whatsapp} target="_blank" rel="noreferrer">Send on WhatsApp</a>
          <button type="button" className="btn" onClick={copyLink}>Copy payment link</button>
        </div>
      ) : null}
    </Card>
  );
}

function dateInputValue(value) {
  if (!value) return "";
  return String(value).slice(0, 10);
}

export default function OrderDetailPage({ params }) {
  const { reference } = use(params);
  const toast = useToast();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [form, setForm] = useState({ status: "", courier: "", awb: "", note: "" });
  const [deliveryDate, setDeliveryDate] = useState("");
  const [saving, setSaving] = useState(false);
  const [savingDate, setSavingDate] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);

  useEffect(() => {
    let cancelled = false;
    api(`/orders/${encodeURIComponent(reference)}`)
      .then(({ order: o }) => {
        if (cancelled) return;
        setOrder(o);
        setError("");
        const currentIndex = FLOW.indexOf(o.status);
        const next = FLOW[currentIndex + 1] ?? o.status;
        setForm({ status: next, courier: o.courier ?? "", awb: o.awb ?? "", note: "" });
        setDeliveryDate(dateInputValue(o.estimatedDelivery));
      })
      .catch((e) => !cancelled && setError(e.message));
    return () => { cancelled = true; };
  }, [reference, reloadKey]);

  const update = async (status) => {
    setSaving(true);
    try {
      await api(`/orders/${encodeURIComponent(reference)}/status`, { method: "PATCH", body: { ...form, status } });
      toast(`Order marked as ${STATUS_META[status].label.toLowerCase()}`);
      setConfirmCancel(false);
      setReloadKey((k) => k + 1);
    } catch (e) {
      toast(e.message, "error");
    } finally {
      setSaving(false);
    }
  };

  const saveDeliveryDate = async (e) => {
    e.preventDefault();
    setSavingDate(true);
    try {
      const result = await api(`/orders/${encodeURIComponent(reference)}/delivery-date`, {
        method: "PATCH",
        body: { expectedDelivery: deliveryDate || null },
      });
      setOrder((current) => ({ ...current, estimatedDelivery: result.order.estimatedDelivery }));
      setDeliveryDate(dateInputValue(result.order.estimatedDelivery));
      toast("Expected delivery date updated successfully.");
    } catch (e) {
      toast(e.message, "error");
    } finally {
      setSavingDate(false);
    }
  };

  if (error) {
    return (
      <>
        <Link href="/orders" className="crumb"><ArrowLeft size={14} /> Back to orders</Link>
        <div className="alert error">{error}</div>
      </>
    );
  }
  if (!order) return <div className="loading">Loading order…</div>;

  const closed = order.status === "cancelled";
  const awaitingPayment = order.status === "pending_payment";
  const delivered = order.status === "delivered";
  const payment = order.payment ?? {};
  const blocker = order.prebooking?.packingBlocker ?? null;
  const currentIndex = FLOW.indexOf(order.status);
  const nextStatus = FLOW[currentIndex + 1];

  return (
    <>
      <Link href="/orders" className="crumb"><ArrowLeft size={14} /> Back to orders</Link>
      <div className="page-head">
        <div>
          <h1 className="mono" style={{ fontFamily: "inherit", fontSize: 32 }}>#{order.id}</h1>
          <p>Placed {formatDateTime(order.placedAt)} · <StatusPill status={order.displayStatus} /></p>
        </div>
      </div>

      <div className="form-layout">
        <div>
          <Card title="Items" icon={Package}>
            <div className="table-wrap">
              <table>
                <thead><tr><th>Product</th><th>Size</th><th>Qty</th><th className="right">Price</th></tr></thead>
                <tbody>
                  {order.items.map((item, i) => (
                    <tr key={i}>
                      <td>
                        <div className="cell-product">
                          <Thumb src={item.image} alt={item.title} />
                          <div>
                            <Link className="link" style={{ color: "inherit" }} href={`/products/${item.productId}`}>{item.title}</Link>
                            <div className="subtle mono">{item.productId}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        {item.size}
                        {item.tailorFit ? (
                          <details style={{ marginTop: 4 }}>
                            <summary className="link" style={{ cursor: "pointer", fontSize: 13 }}>Measurements</summary>
                            <div style={{ fontSize: 13, marginTop: 6, lineHeight: 1.6 }}>
                              {Object.entries(MEASUREMENT_LABELS)
                                .filter(([key]) => item.tailorFit.measurements?.[key] !== undefined)
                                .map(([key, label]) => (
                                  <div key={key}>{label}: <strong>{item.tailorFit.measurements[key]} {UNIT_LABEL[item.tailorFit.unit]}</strong></div>
                                ))}
                              {item.tailorFit.instructions ? (
                                <div style={{ whiteSpace: "pre-line", marginTop: 4 }}><em>{item.tailorFit.instructions}</em></div>
                              ) : null}
                              <Link className="link" href={`/tailor-fit`}>Request {item.tailorFit.reference}</Link>
                            </div>
                          </details>
                        ) : null}
                      </td>
                      <td>{item.quantity}</td>
                      <td className="right">{formatINR(item.unitPrice * item.quantity)}</td>
                    </tr>
                  ))}
                  <tr><td colSpan={3} className="right muted">Subtotal</td><td className="right">{formatINR(order.subtotal)}</td></tr>
                  <tr><td colSpan={3} className="right muted">Shipping</td><td className="right">{order.shippingFee ? formatINR(order.shippingFee) : "Free"}</td></tr>
                  <tr><td colSpan={3} className="right"><strong>Total</strong></td><td className="right"><strong>{formatINR(order.total)}</strong></td></tr>
                </tbody>
              </table>
            </div>
          </Card>

          <Card title="Tracking history" icon={Truck}>
            <ol className="timeline">
              {order.events.map((event, i) => (
                <li key={i}>
                  <strong>{event.label}</strong>
                  <div className="muted">{event.description}</div>
                  <div className="subtle">{formatDateTime(event.occurredAt)}</div>
                </li>
              ))}
            </ol>
          </Card>
        </div>

        <div>
          {order.prebooking && !awaitingPayment ? (
            <PrebookingCard order={order} onChanged={() => setReloadKey((k) => k + 1)} />
          ) : null}

          <Card title="Payment" icon={CreditCard}>
            <dl className="dl">
              <dt>Method</dt>
              <dd>{payment.method === "cod" ? "Cash on Delivery" : payment.method === "razorpay" ? "Online (Razorpay)" : "—"}</dd>
              <dt>Status</dt>
              <dd><span className={`pill ${PAYMENT_META[payment.status]?.tone ?? "grey"}`}>{PAYMENT_META[payment.status]?.label ?? "—"}</span></dd>
              {payment.razorpayPaymentId ? (<><dt>Payment ID</dt><dd className="mono">{payment.razorpayPaymentId}</dd></>) : null}
              {payment.paidAt ? (<><dt>Paid on</dt><dd>{formatDateTime(payment.paidAt)}</dd></>) : null}
              {order.prebooking?.balancePaymentId ? (<><dt>Balance payment ID</dt><dd className="mono">{order.prebooking.balancePaymentId}</dd></>) : null}
              {order.prebooking?.balancePaidAt ? (<><dt>Balance paid on</dt><dd>{formatDateTime(order.prebooking.balancePaidAt)}</dd></>) : null}
            </dl>
          </Card>

          <Card title="Expected delivery" icon={CalendarDays}>
            <p className="muted">Current expected delivery: <strong>{order.estimatedDelivery ? formatDate(order.estimatedDelivery) : "Not set"}</strong></p>
            <form onSubmit={saveDeliveryDate} style={{ display: "grid", gap: 12 }}>
              <label className="field">
                <span>Change expected delivery date</span>
                <input className="input" type="date" value={deliveryDate} onChange={(e) => setDeliveryDate(e.target.value)} disabled={savingDate} />
              </label>
              <button type="submit" className="btn primary" disabled={savingDate}>{savingDate ? "Saving…" : "Save delivery date"}</button>
              {deliveryDate ? <button type="button" className="btn" disabled={savingDate} onClick={() => setDeliveryDate("")}>Clear selected date</button> : null}
            </form>
          </Card>

          <Card title="Update status" icon={Truck}>
            {awaitingPayment ? (
              <p className="muted">This online order is waiting for payment and isn't confirmed yet. It becomes an order once the customer pays, or is dropped automatically if they don't. Its stock is held meanwhile.</p>
            ) : closed ? (
              <p className="muted">This order is cancelled. Its stock has been returned.</p>
            ) : delivered ? (
              <p className="muted">This order has been delivered. No further delivery stages remain.</p>
            ) : (
              <form onSubmit={(e) => { e.preventDefault(); update(form.status); }} style={{ display: "grid", gap: 12 }}>
                {blocker ? <p className="muted" style={{ margin: 0 }}>{blocker}</p> : null}
                <label className="field">
                  <span>Next delivery status</span>
                  <select className="input" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                    {nextStatus ? <option value={nextStatus}>{STATUS_META[nextStatus].label}</option> : null}
                  </select>
                </label>
                <label className="field">
                  <span>Courier</span>
                  <input className="input" value={form.courier} maxLength={100} placeholder="e.g. BlueDart Express" onChange={(e) => setForm({ ...form, courier: e.target.value })} />
                </label>
                <label className="field">
                  <span>AWB / tracking no.</span>
                  <input className="input" value={form.awb} maxLength={50} onChange={(e) => setForm({ ...form, awb: e.target.value })} />
                </label>
                <label className="field">
                  <span>Note for customer (optional)</span>
                  <textarea className="input" value={form.note} maxLength={300} placeholder="Shown on the tracking timeline" onChange={(e) => setForm({ ...form, note: e.target.value })} />
                </label>
                <button type="submit" className="btn primary" disabled={saving || !nextStatus || Boolean(blocker)}>{saving ? "Saving…" : "Update order"}</button>
                <button type="button" className="btn danger" disabled={saving} onClick={() => setConfirmCancel(true)}>Cancel order</button>
              </form>
            )}
          </Card>

          <Card title="Customer" icon={User}>
            <dl className="dl">
              <dt>Name</dt><dd><Link className="link" href={`/customers/${order.customerId}`}>{order.contact.name}</Link></dd>
              <dt>Email</dt><dd>{order.contact.email}</dd>
              <dt>Phone</dt><dd>{order.contact.phone}</dd>
            </dl>
          </Card>

          <Card title="Ship to" icon={MapPin}>
            <p style={{ margin: 0, lineHeight: 1.6 }}>
              {order.shipping.line1}<br />
              {order.shipping.line2 ? <>{order.shipping.line2}<br /></> : null}
              {order.shipping.city}, {order.shipping.state} {order.shipping.postalCode}<br />
              {order.shipping.country}
            </p>
            <p className="subtle" style={{ marginBottom: 0 }}>Estimated delivery: {formatDate(order.estimatedDelivery)}</p>
          </Card>
        </div>
      </div>

      {confirmCancel ? (
        <ConfirmDialog
          title="Cancel this order?"
          message={`The customer will see the order as cancelled and its items go back into stock. This can't be undone.${
            payment.method === "razorpay" && ["paid", "advance_paid"].includes(payment.status) ? " Money already paid is not returned automatically: refund it in your Razorpay dashboard." : ""
          }`}
          confirmLabel="Cancel order"
          danger
          busy={saving}
          onConfirm={() => update("cancelled")}
          onCancel={() => setConfirmCancel(false)}
        />
      ) : null}
    </>
  );
}

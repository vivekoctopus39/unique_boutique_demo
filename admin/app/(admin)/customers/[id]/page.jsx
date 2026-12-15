"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ShoppingCart, User } from "lucide-react";
import { api } from "../../../../src/api.js";
import { useAuth } from "../../../../src/auth.jsx";
import { formatDate, formatINR, userCode } from "../../../../src/format.js";
import { ActivePill, Card, ConfirmDialog, StatusPill, useToast } from "../../../../src/components/ui.jsx";

export default function CustomerDetailPage({ params }) {
  const { id } = use(params);
  const { admin } = useAuth();
  const router = useRouter();
  const toast = useToast();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [confirm, setConfirm] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    api(`/customers/${encodeURIComponent(id)}`)
      .then((d) => !cancelled && setData(d))
      .catch((e) => !cancelled && setError(e.message));
    return () => { cancelled = true; };
  }, [id, reloadKey]);

  const act = async () => {
    setBusy(true);
    try {
      if (confirm === "delete") {
        await api(`/customers/${id}`, { method: "DELETE" });
        toast("Customer deleted");
        router.push("/customers");
        return;
      }
      await api(`/customers/${id}`, { method: "PATCH", body: { isActive: confirm === "activate" } });
      toast(confirm === "activate" ? "Account reactivated" : "Account deactivated — they can no longer log in");
      setReloadKey((k) => k + 1);
    } catch (e) {
      toast(e.message, "error");
    } finally {
      setBusy(false);
      setConfirm(null);
    }
  };

  if (error) {
    return (
      <>
        <Link href="/customers" className="crumb"><ArrowLeft size={14} /> Back to customers</Link>
        <div className="alert error">{error}</div>
      </>
    );
  }
  if (!data) return <div className="loading">Loading…</div>;
  const { customer, orders } = data;
  const isSelf = admin?.id === String(customer.id);

  return (
    <>
      <Link href="/customers" className="crumb"><ArrowLeft size={14} /> Back to customers</Link>
      <div className="page-head">
        <div>
          <h1>{customer.name}</h1>
          <p><span className="mono">{userCode(customer.id)}</span> · <ActivePill active={customer.isActive} />{customer.role === "admin" ? <> · <span className="pill amber">Admin</span></> : null}</p>
        </div>
        {!isSelf ? (
          <div className="btn-row">
            {customer.isActive ? (
              <button type="button" className="btn" onClick={() => setConfirm("deactivate")}>Deactivate</button>
            ) : (
              <button type="button" className="btn primary" onClick={() => setConfirm("activate")}>Reactivate</button>
            )}
            <button type="button" className="btn danger" onClick={() => setConfirm("delete")}>Delete</button>
          </div>
        ) : null}
      </div>

      <div className="form-layout">
        <Card title={`Orders (${orders.length})`} icon={ShoppingCart}>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Order ID</th><th>Date</th><th>Amount</th><th>Status</th></tr></thead>
              <tbody>
                {orders.length === 0 ? (
                  <tr><td colSpan={4} className="empty">No orders yet.</td></tr>
                ) : (
                  orders.map((o) => (
                    <tr key={o.id} className="clickable" onClick={() => router.push(`/orders/${o.id}`)}>
                      <td className="mono">#{o.id}</td>
                      <td>{formatDate(o.placedAt)}</td>
                      <td>{formatINR(o.total)}</td>
                      <td><StatusPill status={o.status} /></td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>
        <Card title="Profile" icon={User}>
          <dl className="dl">
            <dt>Email</dt><dd>{customer.email}</dd>
            <dt>Phone</dt><dd>{customer.phone ?? "—"}</dd>
            <dt>Joined</dt><dd>{formatDate(customer.createdAt)}</dd>
            <dt>Orders</dt><dd>{customer.orderCount}</dd>
            <dt>Total spent</dt><dd>{formatINR(customer.totalSpent)}</dd>
          </dl>
        </Card>
      </div>

      {confirm ? (
        <ConfirmDialog
          title={confirm === "delete" ? "Delete customer?" : confirm === "activate" ? "Reactivate account?" : "Deactivate account?"}
          message={
            confirm === "delete"
              ? "The account is deleted permanently. Customers with orders can't be deleted — deactivate them instead."
              : confirm === "activate"
                ? "They will be able to log in and shop again."
                : "They will be logged out and can no longer log in or place orders. Their order history is kept."
          }
          confirmLabel={confirm === "delete" ? "Delete" : confirm === "activate" ? "Reactivate" : "Deactivate"}
          danger={confirm !== "activate"}
          busy={busy}
          onConfirm={act}
          onCancel={() => setConfirm(null)}
        />
      ) : null}
    </>
  );
}

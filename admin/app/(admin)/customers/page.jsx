"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Users } from "lucide-react";
import { api, qs } from "../../../src/api.js";
import { GENDER_LABEL, formatDate, formatINR, userCode } from "../../../src/format.js";
import { ActivePill, Card, ConfirmDialog, Pager, SearchInput, useDebounced, useToast } from "../../../src/components/ui.jsx";

export default function CustomersPage() {
  const router = useRouter();
  const toast = useToast();
  const [search, setSearch] = useState("");
  const q = useDebounced(search);
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [confirm, setConfirm] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    api(`/customers${qs({ q, status, page })}`)
      .then((d) => { if (cancelled) return; setData(d); setError(""); })
      .catch((e) => !cancelled && setError(e.message));
    return () => { cancelled = true; };
  }, [q, status, page, reloadKey]);

  const remove = async () => {
    setBusy(true);
    try {
      await api(`/customers/${confirm.id}`, { method: "DELETE" });
      toast("Customer deleted");
      setConfirm(null);
      setReloadKey((k) => k + 1);
    } catch (e) {
      toast(e.message, "error");
      setConfirm(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Customers</h1>
          <p>Everyone who has registered on the storefront.</p>
        </div>
      </div>

      <Card title="Users Management" icon={Users}>
        <div className="toolbar">
          <SearchInput value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search name, email or phone" />
          <select className="input" style={{ width: 160 }} value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} aria-label="Status">
            <option value="">All users</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>

        {error ? <div className="alert error">{error}</div> : null}

        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>ID</th><th>Name</th><th>Email</th><th>Phone</th><th>Gender</th><th>Size</th><th>Joined</th><th>Orders</th><th>Spent</th><th>Status</th><th /></tr>
            </thead>
            <tbody>
              {!data ? (
                <tr><td colSpan={11} className="empty">Loading…</td></tr>
              ) : data.customers.length === 0 ? (
                <tr><td colSpan={11} className="empty">No customers found.</td></tr>
              ) : (
                data.customers.map((c) => (
                  <tr key={c.id}>
                    <td className="mono">{userCode(c.id)}</td>
                    <td>{c.name}{c.role === "admin" ? <span className="pill amber" style={{ marginLeft: 6 }}>Admin</span> : null}</td>
                    <td className="muted">{c.email}</td>
                    <td className="muted">{c.phone ?? "—"}</td>
                    <td>{GENDER_LABEL[c.gender] ?? "—"}</td>
                    <td>{c.preferredSize ?? "—"}</td>
                    <td>{formatDate(c.createdAt)}</td>
                    <td>{c.orderCount}</td>
                    <td>{formatINR(c.totalSpent)}</td>
                    <td><ActivePill active={c.isActive} /></td>
                    <td>
                      <div className="btn-row">
                        <button type="button" className="btn small" onClick={() => router.push(`/customers/${c.id}`)}>View</button>
                        <button type="button" className="btn small danger" onClick={() => setConfirm(c)}>Delete</button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {data ? <Pager page={data.page} size={data.size} total={data.total} onPage={setPage} /> : null}
      </Card>

      {confirm ? (
        <ConfirmDialog
          title="Delete customer?"
          message={`${confirm.name}'s account will be permanently deleted. Customers who have placed orders can't be deleted — deactivate them instead.`}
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

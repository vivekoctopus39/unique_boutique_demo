"use client";

import { useEffect, useState } from "react";
import { Download, Mail, Plus } from "lucide-react";
import { api, qs } from "../../../src/api.js";
import { formatDate } from "../../../src/format.js";
import { Card, ConfirmDialog, Pager, SearchInput, useDebounced, useToast } from "../../../src/components/ui.jsx";

const TABS = [
  { value: "", label: "All" },
  { value: "active", label: "Subscribed" },
  { value: "unsubscribed", label: "Unsubscribed" },
];

export default function NewsletterPage() {
  const toast = useToast();
  const [search, setSearch] = useState("");
  const q = useDebounced(search);
  const [status, setStatus] = useState("active");
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [newEmail, setNewEmail] = useState("");
  const [adding, setAdding] = useState(false);
  const [confirm, setConfirm] = useState(null);
  const reload = () => setReloadKey((k) => k + 1);

  useEffect(() => {
    let cancelled = false;
    api(`/newsletter${qs({ q, status, page })}`)
      .then((d) => { if (cancelled) return; setData(d); setError(""); })
      .catch((e) => !cancelled && setError(e.message));
    return () => { cancelled = true; };
  }, [q, status, page, reloadKey]);

  const add = async (event) => {
    event.preventDefault();
    setAdding(true);
    try {
      await api("/newsletter", { method: "POST", body: { email: newEmail } });
      toast(`${newEmail} added to the list`);
      setNewEmail("");
      reload();
    } catch (e) {
      toast(e.message, "error");
    } finally {
      setAdding(false);
    }
  };

  const setActive = async (subscriber, isActive) => {
    try {
      await api(`/newsletter/${subscriber.id}`, { method: "PATCH", body: { isActive } });
      toast(isActive ? `${subscriber.email} resubscribed` : `${subscriber.email} unsubscribed`);
      reload();
    } catch (e) {
      toast(e.message, "error");
    }
  };

  const remove = async () => {
    try {
      await api(`/newsletter/${confirm.id}`, { method: "DELETE" });
      toast(`${confirm.email} removed`);
      reload();
    } catch (e) {
      toast(e.message, "error");
    } finally {
      setConfirm(null);
    }
  };

  const exportStatus = status || "all";

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Newsletter</h1>
          <p>People who signed up through the store footer, plus anyone you add by hand.</p>
        </div>
        <a className="btn primary" href={`/api/newsletter/export.csv${qs({ status: exportStatus })}`} download>
          <Download size={16} /> Export CSV
        </a>
      </div>

      {data ? (
        <div className="stats">
          <div className="stat"><span>Subscribed</span><strong>{data.summary.active}</strong></div>
          <div className="stat"><span>New in last 30 days</span><strong style={{ color: "var(--green)" }}>+{data.summary.new_30d}</strong></div>
          <div className="stat"><span>Unsubscribed</span><strong>{data.summary.unsubscribed}</strong></div>
          <div className="stat">
            <span>Add a subscriber</span>
            <form onSubmit={add} className="btn-row" style={{ marginTop: 6, flexWrap: "nowrap" }}>
              <input className="input" type="email" required maxLength={254} value={newEmail} onChange={(e) => setNewEmail(e.target.value)} placeholder="email@example.com" aria-label="Email to add" style={{ padding: "7px 10px" }} />
              <button type="submit" className="btn small" disabled={adding} aria-label="Add subscriber"><Plus size={14} /></button>
            </form>
          </div>
        </div>
      ) : null}

      <Card title="Subscribers" icon={Mail}>
        <div className="toolbar">
          <SearchInput value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search email" />
          <div className="tabs">
            {TABS.map((t) => (
              <button key={t.value || "all"} type="button" className={`tab ${status === t.value ? "active" : ""}`} onClick={() => { setStatus(t.value); setPage(1); }}>
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {error ? <div className="alert error">{error}</div> : null}

        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Email</th><th>Status</th><th>Source</th><th>Subscribed</th><th>Unsubscribed</th><th className="right">Actions</th></tr>
            </thead>
            <tbody>
              {!data ? (
                <tr><td colSpan={6} className="empty">Loading…</td></tr>
              ) : data.subscribers.length === 0 ? (
                <tr><td colSpan={6} className="empty">{q || status ? "No subscribers match." : "No subscribers yet — the footer signup on the store feeds this list."}</td></tr>
              ) : (
                data.subscribers.map((s) => (
                  <tr key={s.id}>
                    <td>
                      {s.email}
                      {s.isCustomer ? <span className="pill amber" style={{ marginLeft: 8 }}>Customer</span> : null}
                    </td>
                    <td><span className={`pill ${s.isActive ? "green" : "grey"}`}>{s.isActive ? "Subscribed" : "Unsubscribed"}</span></td>
                    <td className="muted">{s.source === "admin" ? "Added by admin" : "Store footer"}</td>
                    <td>{formatDate(s.subscribedAt)}</td>
                    <td className="muted">{s.unsubscribedAt ? formatDate(s.unsubscribedAt) : "—"}</td>
                    <td className="right">
                      <div className="btn-row" style={{ justifyContent: "flex-end" }}>
                        {s.isActive ? (
                          <button type="button" className="btn small" onClick={() => setActive(s, false)}>Unsubscribe</button>
                        ) : (
                          <button type="button" className="btn small" onClick={() => setActive(s, true)}>Resubscribe</button>
                        )}
                        <button type="button" className="btn small danger" onClick={() => setConfirm(s)}>Delete</button>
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
          title="Delete subscriber?"
          message={`${confirm.email} will be removed from the list entirely. To keep a record that they opted out, unsubscribe them instead.`}
          confirmLabel="Delete"
          danger
          onConfirm={remove}
          onCancel={() => setConfirm(null)}
        />
      ) : null}
    </>
  );
}

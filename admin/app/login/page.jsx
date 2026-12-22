"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "../../src/auth.jsx";

function LoginForm() {
  const { admin, login } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const from = (() => {
    const f = searchParams.get("from") ?? "/";
    return f.startsWith("/") && !f.startsWith("//") ? f : "/";
  })();

  // Already logged in: go on to the page they came from. A redirect changes the router, so it
  // must run in an effect — doing it while rendering is what React's warning was about.
  useEffect(() => {
    if (admin) router.replace(from);
  }, [admin, from, router]);

  if (admin) return null;

  const onSubmit = async (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      await login(String(form.get("email")), String(form.get("password")));
      router.replace(from);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="login">
      <div className="login-art">
        <div className="brand" style={{ padding: 0 }}>
          <img src="/logo.jpeg" alt="Unique Boutique" className="brand-logo large" width="656" height="562" />
        </div>
        <div>
          <h2>Admin Studio</h2>
          <p>Timeless Elegance. Modern You.</p>
        </div>
      </div>
      <div className="login-form">
        <form onSubmit={onSubmit}>
          <h1>Welcome back</h1>
          <p className="muted" style={{ margin: 0 }}>Log in with an admin account to manage the boutique.</p>
          {error ? <div className="alert error" role="alert">{error}</div> : null}
          <label className="field">
            <span>Email</span>
            <input className="input" name="email" type="email" required autoComplete="username" autoFocus />
          </label>
          <label className="field">
            <span>Password</span>
            <input className="input" name="password" type="password" required autoComplete="current-password" />
          </label>
          <button type="submit" className="btn primary" disabled={busy} style={{ padding: "12px" }}>
            {busy ? "Logging in…" : "Log in"}
          </button>
       
        </form>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}

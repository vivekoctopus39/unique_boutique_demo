"use client";

import { useState } from "react";
import { Lock, Mail, Phone, ShieldCheck, User } from "lucide-react";
import Modal from "./Modal";
import { useShop } from "@/context/ShopContext";
import { cn } from "@/lib/utils";

type Tab = "login" | "register";

const inputClass =
  "w-full rounded-lg border border-line bg-white py-2.5 pr-3 pl-10 text-sm text-ink placeholder:text-ink-subtle focus:border-brand-pink focus:outline-none";

export default function AuthModal() {
  const { overlay, closeOverlay } = useShop();
  const [tab, setTab] = useState<Tab>("login");
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    // Static phase — no auth backend is wired up yet.
    setSubmitted(true);
  };

  const close = () => {
    setSubmitted(false);
    closeOverlay();
  };

  return (
    <Modal
      open={overlay === "auth"}
      onClose={close}
      title={tab === "login" ? "Welcome back" : "Create your account"}
      subtitle="Track orders, save your wishlist and get early access to drops."
      className="sm:max-w-md"
    >
      {submitted ? (
        <div className="flex flex-col items-center gap-3 py-8 text-center">
          <div className="grid h-14 w-14 place-items-center rounded-full bg-brand-pink-soft">
            <ShieldCheck className="h-7 w-7 text-brand-pink" aria-hidden="true" />
          </div>
          <p className="font-display text-lg font-semibold text-ink">
            Demo only — no account created
          </p>
          <p className="max-w-xs text-sm text-ink-muted">
            Authentication is not wired up in this static phase. The form captures
            input and validates locally.
          </p>
          <button
            type="button"
            onClick={close}
            className="mt-2 rounded-lg bg-brand-pink px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-pink-dark"
          >
            Close
          </button>
        </div>
      ) : (
        <>
          <div className="mb-5 grid grid-cols-2 gap-1 rounded-lg bg-cream p-1">
            {(["login", "register"] as const).map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setTab(value)}
                aria-pressed={tab === value}
                className={cn(
                  "rounded-md py-2 text-sm font-semibold transition-colors",
                  tab === value
                    ? "bg-white text-brand-pink shadow-sm"
                    : "text-ink-muted hover:text-ink",
                )}
              >
                {value === "login" ? "Login" : "Register"}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            {tab === "register" ? (
              <div className="relative">
                <User
                  className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-subtle"
                  aria-hidden="true"
                />
                <input
                  required
                  name="name"
                  type="text"
                  placeholder="Full name"
                  aria-label="Full name"
                  className={inputClass}
                />
              </div>
            ) : null}

            <div className="relative">
              <Mail
                className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-subtle"
                aria-hidden="true"
              />
              <input
                required
                name="email"
                type="email"
                placeholder="Email address"
                aria-label="Email address"
                className={inputClass}
              />
            </div>

            {tab === "register" ? (
              <div className="relative">
                <Phone
                  className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-subtle"
                  aria-hidden="true"
                />
                <input
                  required
                  name="phone"
                  type="tel"
                  inputMode="tel"
                  pattern="[0-9+ ]{10,15}"
                  placeholder="Mobile number"
                  aria-label="Mobile number"
                  className={inputClass}
                />
              </div>
            ) : null}

            <div className="relative">
              <Lock
                className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-subtle"
                aria-hidden="true"
              />
              <input
                required
                name="password"
                type="password"
                minLength={6}
                placeholder="Password"
                aria-label="Password"
                className={inputClass}
              />
            </div>

            {tab === "login" ? (
              <div className="flex justify-end">
                <button
                  type="button"
                  className="text-xs font-medium text-brand-brown underline-offset-4 hover:text-brand-pink hover:underline"
                >
                  Forgot password?
                </button>
              </div>
            ) : null}

            <button
              type="submit"
              className="w-full rounded-lg bg-brand-pink px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-pink-dark"
            >
              {tab === "login" ? "Login" : "Create account"}
            </button>
          </form>

          <p className="mt-4 text-center text-[11px] leading-relaxed text-ink-subtle">
            By continuing you agree to the Unique Boutique Terms of Service and
            Privacy Policy.
          </p>
        </>
      )}
    </Modal>
  );
}

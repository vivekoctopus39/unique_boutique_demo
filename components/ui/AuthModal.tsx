"use client";

import { useState } from "react";
import { Lock, Mail, Phone, ShieldCheck, User } from "lucide-react";
import Modal from "./Modal";
import { useShop } from "@/context/ShopContext";
import { GENDER_OPTIONS, PREFERRED_SIZES } from "@/lib/profile";
import { cn } from "@/lib/utils";

type Tab = "login" | "register";

const inputClass =
  "w-full rounded-lg border border-line bg-white py-2.5 pr-3 pl-10 text-sm text-ink placeholder:text-ink-subtle focus:border-brand-pink focus:outline-none";

const selectClass =
  "w-full rounded-lg border border-line bg-white px-3 py-2.5 text-sm text-ink focus:border-brand-pink focus:outline-none";

export default function AuthModal() {
  const { overlay, closeOverlay, onAuthenticated } = useShop();
  const [tab, setTab] = useState<Tab>("login");
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setError("");

    const form = new FormData(event.currentTarget);
    const body =
      tab === "register"
        ? {
            name: String(form.get("name") ?? ""),
            email: String(form.get("email") ?? ""),
            phone: String(form.get("phone") ?? ""),
            gender: String(form.get("gender") ?? ""),
            preferredSize: String(form.get("preferredSize") ?? "") || null,
            password: String(form.get("password") ?? ""),
          }
        : {
            email: String(form.get("email") ?? ""),
            password: String(form.get("password") ?? ""),
          };

    try {
      const response = await fetch(`/api/auth/${tab}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await response.json();

      if (!response.ok) {
        setError(typeof data.error === "string" ? data.error : "Authentication failed.");
        return;
      }

      // If the user was mid-shopping (add to bag / checkout), carry on with that.
      const resumed = onAuthenticated(data.customer);
      if (resumed) return;

      setSuccessMessage(
        tab === "register" ? "Your account has been created." : "You are now logged in.",
      );
      setSubmitted(true);
    } catch {
      setError("Unable to connect. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const close = () => {
    setSubmitted(false);
    setError("");
    setSuccessMessage("");
    closeOverlay();
  };

  return (
    <Modal
      open={overlay === "auth"}
      onClose={close}
      title={tab === "login" ? "Welcome back" : "Create your account"}
      subtitle="Log in to shop, track your orders and save your wishlist."
      className="sm:max-w-md"
    >
      {submitted ? (
        <div className="flex flex-col items-center gap-3 py-8 text-center">
          <div className="grid h-14 w-14 place-items-center rounded-full bg-brand-pink-soft">
            <ShieldCheck className="h-7 w-7 text-brand-pink" aria-hidden="true" />
          </div>
          <p className="font-display text-lg font-semibold text-ink">
            {tab === "register" ? "Account created" : "Login successful"}
          </p>
          <p className="max-w-xs text-sm text-ink-muted">
            {successMessage}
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
                onClick={() => {
                  setTab(value);
                  setError("");
                }}
                disabled={loading}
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
                  inputMode="numeric"
                  autoComplete="tel-national"
                  maxLength={10}
                  pattern="[6-9][0-9]{9}"
                  title="Enter a 10-digit mobile number starting with 6, 7, 8 or 9."
                  placeholder="10-digit mobile number"
                  aria-label="10-digit mobile number"
                  onInput={(event) => {
                    // Digits only, at most 10, and a clear message instead of the browser's generic one.
                    const input = event.currentTarget;
                    input.value = input.value.replace(/\D/g, "").slice(0, 10);
                    input.setCustomValidity(
                      input.value === "" || /^[6-9][0-9]{9}$/.test(input.value)
                        ? ""
                        : /^[6-9]/.test(input.value)
                          ? "Mobile number must be exactly 10 digits."
                          : "Mobile number must start with 6, 7, 8 or 9.",
                    );
                  }}
                  className={inputClass}
                />
              </div>
            ) : null}

            {tab === "register" ? (
              <div className="grid grid-cols-2 gap-3">
                <select required name="gender" defaultValue="" aria-label="Gender" className={selectClass}>
                  <option value="" disabled>Gender *</option>
                  {GENDER_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
                <select name="preferredSize" defaultValue="" aria-label="Preferred size (optional)" className={selectClass}>
                  <option value="">Size (optional)</option>
                  {PREFERRED_SIZES.map((size) => (
                    <option key={size} value={size}>{size}</option>
                  ))}
                </select>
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
                minLength={8}
                maxLength={128}
                placeholder="Password"
                aria-label="Password"
                className={inputClass}
              />
            </div>

            {error ? (
              <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
              </p>
            ) : null}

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
              disabled={loading}
              className="w-full rounded-lg bg-brand-pink px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-pink-dark"
            >
              {loading
                ? "Please wait..."
                : tab === "login"
                  ? "Login"
                  : "Create account"}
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

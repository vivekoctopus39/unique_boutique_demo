"use client";

import { useMemo, useState } from "react";
import {
  CalendarCheck,
  Check,
  ChevronDown,
  MapPin,
  Store,
  ThumbsUp,
  Users,
} from "lucide-react";
import SectionHeading from "@/components/ui/SectionHeading";
import { INDIAN_STATES, EXHIBITION_FORMATS } from "@/data/site";
import { cn } from "@/lib/utils";

const inputClass =
  "w-full rounded-lg border border-line bg-white px-3 py-2.5 text-sm text-ink placeholder:text-ink-subtle focus:border-brand-pink focus:outline-none";

export default function ExhibitionInterest() {
  const [stateCode, setStateCode] = useState(INDIAN_STATES[0].code);
  /* Local vote tally — seeded from mock data, incremented in the browser only. */
  const [votes, setVotes] = useState<Record<string, number>>(() =>
    Object.fromEntries(INDIAN_STATES.map((s) => [s.code, s.votes])),
  );
  const [votedFor, setVotedFor] = useState<string[]>([]);
  const [submitted, setSubmitted] = useState(false);

  const selected = INDIAN_STATES.find((s) => s.code === stateCode)!;
  const alreadyVoted = votedFor.includes(stateCode);

  const ranked = useMemo(() => {
    const max = Math.max(...Object.values(votes));
    return [...INDIAN_STATES]
      .map((s) => ({ ...s, votes: votes[s.code] }))
      .sort((a, b) => b.votes - a.votes)
      .slice(0, 6)
      .map((s) => ({ ...s, share: Math.round((s.votes / max) * 100) }));
  }, [votes]);

  const registerInterest = () => {
    if (alreadyVoted) return;
    setVotes((prev) => ({ ...prev, [stateCode]: prev[stateCode] + 1 }));
    setVotedFor((prev) => [...prev, stateCode]);
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    registerInterest();
    setSubmitted(true);
  };

  return (
    <section
      id="exhibition"
      className="scroll-mt-28 lg:scroll-mt-32 py-14 sm:py-16 lg:py-20"
      aria-label="Exhibition interest"
    >
      <div className="ub-container">
        <SectionHeading
          eyebrow="Coming to your city"
          title="Interested in an Exhibition?"
          description="Tell us where you are. We plan pop-ups and trunk shows in the states that ask for them the loudest."
          align="center"
        />

        <div className="mt-8 grid gap-4 sm:mt-10 lg:grid-cols-[1fr_1.1fr] lg:gap-6">
          {/* ------------------------- Vote standings ------------------------ */}
          <div className="rounded-2xl border border-line bg-cream p-5 sm:p-6">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-ink">
              <Users className="h-4 w-4 text-brand-pink" aria-hidden="true" />
              Where our clients want us next
            </h3>

            <ul className="mt-5 space-y-3.5">
              {ranked.map((state) => {
                const isSelected = state.code === stateCode;
                return (
                  <li key={state.code}>
                    <div className="flex items-baseline justify-between gap-3 text-sm">
                      <button
                        type="button"
                        onClick={() => setStateCode(state.code)}
                        className={cn(
                          "truncate font-medium transition-colors hover:text-brand-pink",
                          isSelected ? "text-brand-pink" : "text-ink",
                        )}
                      >
                        {state.name}
                      </button>
                      <span className="shrink-0 text-xs font-semibold text-ink-muted tabular-nums">
                        {state.votes.toLocaleString("en-IN")}
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white">
                      <div
                        className={cn(
                          "h-full rounded-full transition-[width] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]",
                          isSelected ? "bg-brand-pink" : "bg-brand-brown/45",
                        )}
                        style={{ width: `${state.share}%` }}
                      />
                    </div>
                    {state.scheduled ? (
                      <p className="mt-1 flex items-center gap-1.5 text-[11px] font-medium text-brand-brown">
                        <CalendarCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        Scheduled · {state.scheduled}
                      </p>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </div>

          {/* ---------------------------- The form --------------------------- */}
          <div className="rounded-2xl border border-line bg-white p-5 sm:p-6 lg:p-7">
            {submitted ? (
              <div className="flex h-full flex-col items-center justify-center gap-3 py-10 text-center">
                <div className="grid h-14 w-14 place-items-center rounded-full bg-brand-pink-soft">
                  <Check className="h-7 w-7 text-brand-pink" aria-hidden="true" />
                </div>
                <p className="font-display text-xl font-semibold text-ink">
                  Your interest is registered
                </p>
                <p className="max-w-sm text-sm text-ink-muted">
                  We have counted your vote for{" "}
                  <strong className="text-brand-brown">{selected.name}</strong>. When a
                  date is locked, you will be the first to know.
                </p>
                <button
                  type="button"
                  onClick={() => setSubmitted(false)}
                  className="mt-2 rounded-lg border border-line px-5 py-2.5 text-sm font-semibold text-ink transition-colors hover:border-brand-pink hover:text-brand-pink"
                >
                  Register another state
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="exhibition-state"
                    className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold tracking-wide text-ink uppercase"
                  >
                    <MapPin className="h-3.5 w-3.5 text-brand-pink" aria-hidden="true" />
                    Select your state
                  </label>
                  <div className="relative">
                    <select
                      id="exhibition-state"
                      value={stateCode}
                      onChange={(event) => setStateCode(event.target.value)}
                      className={cn(inputClass, "appearance-none pr-10")}
                    >
                      {INDIAN_STATES.map((state) => (
                        <option key={state.code} value={state.code}>
                          {state.name}
                          {state.scheduled ? " — show scheduled" : ""}
                        </option>
                      ))}
                    </select>
                    <ChevronDown
                      className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-ink-subtle"
                      aria-hidden="true"
                    />
                  </div>

                  <p className="mt-2 flex items-center gap-1.5 text-xs text-ink-muted">
                    <ThumbsUp className="h-3.5 w-3.5 text-brand-brown" aria-hidden="true" />
                    {votes[stateCode].toLocaleString("en-IN")} people have already asked
                    for a show in {selected.name}
                    {selected.scheduled ? ` · ${selected.scheduled}` : ""}
                  </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="exh-name" className="sr-only">
                      Full name
                    </label>
                    <input
                      id="exh-name"
                      required
                      placeholder="Full name"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label htmlFor="exh-city" className="sr-only">
                      City
                    </label>
                    <input
                      id="exh-city"
                      required
                      placeholder="City"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label htmlFor="exh-phone" className="sr-only">
                      Mobile number
                    </label>
                    <input
                      id="exh-phone"
                      required
                      type="tel"
                      inputMode="tel"
                      placeholder="Mobile number"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label htmlFor="exh-email" className="sr-only">
                      Email address
                    </label>
                    <input
                      id="exh-email"
                      required
                      type="email"
                      placeholder="Email address"
                      className={inputClass}
                    />
                  </div>
                </div>

                <fieldset>
                  <legend className="mb-2 flex items-center gap-1.5 text-xs font-semibold tracking-wide text-ink uppercase">
                    <Store className="h-3.5 w-3.5 text-brand-pink" aria-hidden="true" />
                    What would you attend?
                  </legend>
                  <div className="flex flex-wrap gap-2">
                    {EXHIBITION_FORMATS.map((format, index) => (
                      <label
                        key={format}
                        className="cursor-pointer rounded-lg border border-line px-3 py-2 text-xs font-medium text-ink transition-colors has-checked:border-brand-pink has-checked:bg-brand-pink has-checked:text-white sm:text-sm"
                      >
                        <input
                          type="radio"
                          name="format"
                          value={format}
                          defaultChecked={index === 0}
                          className="sr-only"
                        />
                        {format}
                      </label>
                    ))}
                  </div>
                </fieldset>

                <button
                  type="submit"
                  className="w-full rounded-lg bg-brand-pink px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-pink-dark"
                >
                  Register my interest
                </button>

                <button
                  type="button"
                  onClick={registerInterest}
                  disabled={alreadyVoted}
                  className={cn(
                    "flex w-full items-center justify-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-semibold transition-colors",
                    alreadyVoted
                      ? "cursor-not-allowed border-line text-ink-subtle"
                      : "border-brand-brown text-brand-brown hover:bg-brand-brown hover:text-white",
                  )}
                >
                  <ThumbsUp className="h-4 w-4" aria-hidden="true" />
                  {alreadyVoted
                    ? `Vote counted for ${selected.name}`
                    : `Just vote for ${selected.name}`}
                </button>

                <p className="text-center text-[11px] leading-relaxed text-ink-subtle">
                  Votes are tallied in your browser for this demo — nothing is sent
                  anywhere.
                </p>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

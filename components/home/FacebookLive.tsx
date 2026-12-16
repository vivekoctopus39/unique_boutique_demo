import { Bell, CalendarDays, Play, Radio, Users } from "lucide-react";
import { Facebook } from "@/components/ui/BrandIcons";
import SmartImage from "@/components/ui/SmartImage";
import { LIVE_SCHEDULE } from "@/data/site";
import { getStoreSettings } from "@/lib/settings";
import { getLiveState } from "@/lib/facebook-live";
import FacebookLivePlayer from "@/components/home/FacebookLivePlayer";

export default async function FacebookLive() {
  const site = await getStoreSettings();
  // Live right now (auto-detected) → that stream; else the video pasted in admin; else the picture.
  const live = await getLiveState(site.facebookLiveVideo);
  const embedUrl = live.embedUrl;
  // Live video → Facebook Live URL → main Facebook URL, skipping blanks: an empty
  // href would just reload this page instead of opening Facebook.
  const watchUrl = live.videoUrl || site.facebookLive || site.facebook;
  return (
    <section
      id="facebook-live"
      className="scroll-mt-28 lg:scroll-mt-32 py-14 sm:py-16 lg:py-20"
      aria-label="Facebook Live shopping"
    >
      <div className="ub-container">
        <div className="overflow-hidden rounded-2xl border border-line bg-brand-dark">
          <div className="grid lg:grid-cols-[1.1fr_1fr]">
            {/* ------------------------ Player ------------------------ */}
            <FacebookLivePlayer
              initial={live}
              title={LIVE_SCHEDULE.nextStreamTitle}
              fallback={
            <div className="relative aspect-video w-full overflow-hidden lg:aspect-auto lg:min-h-[420px]">
              <SmartImage
                src={LIVE_SCHEDULE.thumbnail}
                alt={LIVE_SCHEDULE.nextStreamTitle}
                sizes="(max-width: 1024px) 100vw, 55vw"
                className="opacity-80"
              />
              <div
                className="absolute inset-0 bg-gradient-to-t from-brand-dark/85 via-brand-dark/25 to-transparent"
                aria-hidden="true"
              />

              {/* Live pill */}
              <span className="absolute top-4 left-4 inline-flex items-center gap-2 rounded-full bg-brand-pink px-3 py-1.5 text-[11px] font-bold tracking-[0.18em] text-white uppercase">
                <span className="relative flex h-2 w-2" aria-hidden="true">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-white" />
                </span>
                Live
              </span>

              <span className="absolute top-4 right-4 inline-flex items-center gap-1.5 rounded-full bg-brand-dark/70 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-sm">
                <Users className="h-3.5 w-3.5" aria-hidden="true" />
                {LIVE_SCHEDULE.viewers} watching
              </span>

              <a
                href={watchUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Watch the live stream on Facebook"
                className="group absolute inset-0 grid place-items-center"
              >
                <span className="grid h-16 w-16 place-items-center rounded-full bg-white/95 shadow-xl transition-transform duration-300 group-hover:scale-110 sm:h-20 sm:w-20">
                  <Play
                    className="ml-1 h-7 w-7 fill-brand-pink text-brand-pink sm:h-8 sm:w-8"
                    aria-hidden="true"
                  />
                </span>
              </a>

              <div className="absolute inset-x-0 bottom-0 p-4 sm:p-6">
                <p className="text-sm font-semibold text-white sm:text-base">
                  {LIVE_SCHEDULE.nextStreamTitle}
                </p>
              </div>
            </div>
              }
            />

            {/* --------------------------- Details --------------------------- */}
            <div className="p-6 sm:p-8 lg:p-10">
              <span className="inline-flex items-center gap-2 rounded-full border border-brand-pink/50 bg-brand-pink/15 px-3.5 py-1.5 text-[11px] font-semibold tracking-[0.2em] text-brand-pink-soft uppercase">
                <Radio className="h-3.5 w-3.5" aria-hidden="true" />
                Live Shopping
              </span>

              <h2 className="mt-4 text-2xl leading-tight font-semibold text-white text-balance sm:text-3xl">
                Shop with us live on Facebook
              </h2>

              <p className="mt-3 flex items-center gap-2 text-sm font-medium text-brand-pink-soft">
                <CalendarDays className="h-4 w-4" aria-hidden="true" />
                {LIVE_SCHEDULE.nextStreamLabel}
              </p>

              <p className="mt-3 text-sm leading-relaxed text-white/70">
                {LIVE_SCHEDULE.description}
              </p>

              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <a
                  href={watchUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-[#1877F2] px-6 py-3 text-sm font-semibold text-white transition-opacity hover:opacity-90"
                >
                  <Facebook className="h-4 w-4" aria-hidden="true" />
                  {embedUrl ? "Open on Facebook" : "Watch Live on Facebook"}
                </a>
                <a
                  href={site.facebook}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-white/30 px-6 py-3 text-sm font-semibold text-white transition-colors hover:border-white hover:bg-white hover:text-brand-dark"
                >
                  <Bell className="h-4 w-4" aria-hidden="true" />
                  Remind me
                </a>
              </div>

              {/* Replays */}
              <div className="mt-8">
                <p className="text-xs font-semibold tracking-[0.2em] text-white/50 uppercase">
                  Recorded streams
                </p>
                <ul className="mt-3 space-y-2.5">
                  {LIVE_SCHEDULE.replays.map((replay) => (
                    <li key={replay.id}>
                      <a
                        href={site.facebook}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group flex items-center gap-3 rounded-xl border border-white/10 p-2 transition-colors hover:border-brand-pink/50 hover:bg-white/5"
                      >
                        <span className="relative h-12 w-16 shrink-0 overflow-hidden rounded-lg bg-white/10">
                          <SmartImage
                            src={replay.image}
                            alt={replay.title}
                            sizes="64px"
                          />
                          <span className="absolute inset-0 grid place-items-center bg-brand-dark/40">
                            <Play
                              className="h-4 w-4 fill-white text-white"
                              aria-hidden="true"
                            />
                          </span>
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium text-white transition-colors group-hover:text-brand-pink-soft">
                            {replay.title}
                          </span>
                          <span className="block text-xs text-white/50">
                            {replay.duration}
                          </span>
                        </span>
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

import { CalendarDays, Play, Radio, UserPlus } from "lucide-react";
import { Facebook, Instagram } from "@/components/ui/BrandIcons";
import SmartImage from "@/components/ui/SmartImage";
import SectionHeading from "@/components/ui/SectionHeading";
import FacebookLivePlayer from "@/components/home/FacebookLivePlayer";
import { getStoreSettings } from "@/lib/settings";
import { getLiveState } from "@/lib/facebook-live";
import { getLiveChannels, type LiveChannel } from "@/lib/live";
import { cn } from "@/lib/utils";

const BRAND = {
  facebook: {
    name: "Facebook",
    Icon: Facebook,
    button: "bg-[#1877F2] hover:opacity-90",
    pill: "border-[#1877F2]/60 bg-[#1877F2]/20 text-[#9cc3ff]",
  },
  instagram: {
    name: "Instagram",
    Icon: Instagram,
    button: "bg-gradient-to-r from-[#F58529] via-[#DD2A7B] to-[#8134AF] hover:opacity-90",
    pill: "border-[#DD2A7B]/60 bg-[#DD2A7B]/20 text-[#ffb3d6]",
  },
} as const;

function LiveBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 rounded-full bg-brand-pink px-3 py-1.5 text-[11px] font-bold tracking-[0.18em] text-white uppercase",
        className,
      )}
    >
      <span className="relative flex h-2 w-2" aria-hidden="true">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-75 motion-reduce:hidden" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-white" />
      </span>
      Live
    </span>
  );
}

/** Cover picture with a play button that opens the stream on the platform. */
function CoverPlayer({ channel, live, watchUrl }: { channel: LiveChannel; live: boolean; watchUrl: string }) {
  const brand = BRAND[channel.platform];
  return (
    <div className="relative aspect-video w-full overflow-hidden bg-black">
      {channel.cover ? (
        <SmartImage src={channel.cover} alt={channel.title || `${brand.name} Live`} sizes="(max-width: 1024px) 100vw, 50vw" className="opacity-80" />
      ) : null}
      <div className="absolute inset-0 bg-gradient-to-t from-brand-dark/85 via-brand-dark/25 to-transparent" aria-hidden="true" />
      {live ? <LiveBadge className="absolute top-4 left-4" /> : null}
      {watchUrl ? (
        <a
          href={watchUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Watch ${live ? "the live stream" : "us"} on ${brand.name}`}
          className="group absolute inset-0 grid place-items-center"
        >
          <span className="grid h-16 w-16 place-items-center rounded-full bg-white/95 shadow-xl transition-transform duration-300 group-hover:scale-110 sm:h-20 sm:w-20">
            <Play className="ml-1 h-7 w-7 fill-brand-pink text-brand-pink sm:h-8 sm:w-8" aria-hidden="true" />
          </span>
        </a>
      ) : null}
      {channel.title ? (
        <p className="absolute inset-x-0 bottom-0 p-4 text-sm font-semibold text-white sm:p-5 sm:text-base">{channel.title}</p>
      ) : null}
    </div>
  );
}

async function LiveCard({ channel, profileUrl, fallbackWatchUrl }: { channel: LiveChannel; profileUrl: string; fallbackWatchUrl: string }) {
  const brand = BRAND[channel.platform];
  const isFacebook = channel.platform === "facebook";
  // Facebook: a detected broadcast plays automatically; else the admin's video; else the picture.
  const fbState = isFacebook ? await getLiveState(channel.videoUrl) : null;
  const live = channel.liveNow || Boolean(fbState?.live);
  // Skip blanks: an empty href would just reload this page.
  const watchUrl = fbState?.live && fbState.videoUrl ? fbState.videoUrl : channel.watchUrl || fallbackWatchUrl;

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-brand-dark">
      {fbState ? (
        <FacebookLivePlayer
          initial={fbState}
          title={channel.title || "Facebook Live"}
          fallback={<CoverPlayer channel={channel} live={live} watchUrl={watchUrl} />}
        />
      ) : (
        <CoverPlayer channel={channel} live={live} watchUrl={watchUrl} />
      )}

      <div className="flex flex-1 flex-col p-6 sm:p-8">
        <div className="flex flex-wrap items-center gap-2">
          <span className={cn("inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-[11px] font-semibold tracking-[0.2em] uppercase", brand.pill)}>
            <brand.Icon className="h-3.5 w-3.5" aria-hidden="true" />
            {brand.name} Live
          </span>
          {live ? <LiveBadge /> : null}
        </div>

        <h3 className="mt-4 text-xl leading-tight font-semibold text-balance text-white sm:text-2xl">
          {live ? `We're live on ${brand.name} now` : `Shop with us live on ${brand.name}`}
        </h3>

        {channel.scheduleLabel ? (
          <p className="mt-3 flex items-center gap-2 text-sm font-medium text-brand-pink-soft">
            <CalendarDays className="h-4 w-4" aria-hidden="true" />
            {channel.scheduleLabel}
          </p>
        ) : null}

        {channel.description ? (
          <p className="mt-3 text-sm leading-relaxed text-white/70">{channel.description}</p>
        ) : null}

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          {watchUrl ? (
            <a
              href={watchUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={cn("inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-semibold text-white transition-opacity", brand.button)}
            >
              <brand.Icon className="h-4 w-4" aria-hidden="true" />
              {fbState?.embedUrl ? `Open on ${brand.name}` : `Watch live on ${brand.name}`}
            </a>
          ) : null}
          {profileUrl ? (
            <a
              href={profileUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-full border border-white/30 px-6 py-3 text-sm font-semibold text-white transition-colors hover:border-white hover:bg-white hover:text-brand-dark"
            >
              <UserPlus className="h-4 w-4" aria-hidden="true" />
              Follow for alerts
            </a>
          ) : null}
        </div>

        {channel.replays.length ? (
          <div className="mt-8">
            <p className="text-xs font-semibold tracking-[0.2em] text-white/50 uppercase">Recorded streams</p>
            <ul className="mt-3 space-y-2.5">
              {channel.replays.map((replay) => (
                <li key={replay.url}>
                  <a
                    href={replay.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex items-center gap-3 rounded-xl border border-white/10 p-2 transition-colors hover:border-brand-pink/50 hover:bg-white/5"
                  >
                    <span className="relative h-12 w-16 shrink-0 overflow-hidden rounded-lg bg-white/10">
                      {replay.image ? <SmartImage src={replay.image} alt="" sizes="64px" /> : null}
                      <span className="absolute inset-0 grid place-items-center bg-brand-dark/40">
                        <Play className="h-4 w-4 fill-white text-white" aria-hidden="true" />
                      </span>
                    </span>
                    <span className="min-w-0 flex-1 truncate text-sm font-medium text-white transition-colors group-hover:text-brand-pink-soft">
                      {replay.title}
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
    </article>
  );
}

/**
 * "Shop with us live": Facebook Live and Instagram Live side by side, each managed on
 * the admin Live Shopping page. Hidden when both cards are switched off.
 */
export default async function SocialLive() {
  const [channels, site] = await Promise.all([getLiveChannels(), getStoreSettings()]);
  if (channels.length === 0) return null;

  return (
    <section id="live-shopping" className="scroll-mt-28 py-14 sm:py-16 lg:scroll-mt-32 lg:py-20" aria-label="Social media live shopping">
      {/* Old links to /#facebook-live still land here. */}
      <span id="facebook-live" className="block scroll-mt-28 lg:scroll-mt-32" aria-hidden="true" />
      <div className="ub-container">
        <SectionHeading
          eyebrow="Social media live"
          title="Shop with us live"
          description="Join our live sessions on Facebook and Instagram — see every piece draped on camera, ask questions in the comments and reserve pieces live."
          align="center"
        />

        <div className={cn("mt-8 grid gap-5 sm:mt-10 lg:gap-6", channels.length > 1 ? "lg:grid-cols-2" : "mx-auto max-w-3xl")}>
          {channels.map((channel) => (
            <LiveCard
              key={channel.platform}
              channel={channel}
              profileUrl={channel.platform === "facebook" ? site.facebook : site.instagram}
              fallbackWatchUrl={channel.platform === "facebook" ? site.facebookLive || site.facebook : site.instagram}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

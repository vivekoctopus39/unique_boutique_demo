import { Heart, MessageCircle } from "lucide-react";
import { Instagram } from "@/components/ui/BrandIcons";
import SectionHeading from "@/components/ui/SectionHeading";
import SmartImage from "@/components/ui/SmartImage";
import { INSTA_POSTS } from "@/data/site";
import { getStoreSettings } from "@/lib/settings";
import { compactNumber } from "@/lib/utils";

export default async function InstaFeed() {
  const site = await getStoreSettings();
  return (
    <section className="bg-cream py-14 sm:py-16 lg:py-20" aria-label="Instagram feed">
      <div className="ub-container">
        <SectionHeading
          eyebrow={site.handle}
          title="Follow the Boutique"
          description="Studio moments, artisan close-ups and how our clients style their pieces."
          ctaLabel="Follow on Instagram"
          ctaHref={site.instagram}
          align="center"
        />

        <ul className="mt-8 grid grid-cols-2 gap-2.5 sm:mt-10 sm:gap-4 md:grid-cols-3 lg:grid-cols-6">
          {INSTA_POSTS.map((post) => (
            <li key={post.id}>
              <a
                href={post.href}
                target="_blank"
                rel="noopener noreferrer"
                className="group relative block aspect-square overflow-hidden rounded-xl bg-white"
              >
                <SmartImage
                  src={post.image}
                  alt={post.caption}
                  sizes="(max-width: 640px) 48vw, (max-width: 1024px) 31vw, 16vw"
                  className="group-hover:scale-105"
                />

                {/* Overlay — tap-visible on touch, hover-revealed on desktop */}
                <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-brand-dark/90 via-brand-dark/25 to-transparent p-3 opacity-100 transition-opacity duration-300 lg:opacity-0 lg:group-hover:opacity-100 lg:group-focus-visible:opacity-100">
                  <p className="flex items-center gap-1.5 text-[11px] font-semibold text-white">
                    <Instagram className="h-3.5 w-3.5" aria-hidden="true" />
                    {site.handle}
                  </p>
                  <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-white/80">
                    {post.caption}
                  </p>
                  <p className="mt-2 flex items-center gap-3 text-[11px] font-medium text-white">
                    <span className="flex items-center gap-1">
                      <Heart className="h-3.5 w-3.5 fill-white" aria-hidden="true" />
                      {compactNumber(post.likes)}
                    </span>
                    <span className="flex items-center gap-1">
                      <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      {post.comments}
                    </span>
                  </p>
                </div>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

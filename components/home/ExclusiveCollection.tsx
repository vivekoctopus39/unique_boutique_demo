import Link from "next/link";
import { ArrowRight, Crown, Gem, Ruler, Sparkles } from "lucide-react";
import SmartImage from "@/components/ui/SmartImage";
import ProductCard from "@/components/product/ProductCard";
import { exclusiveCollection } from "@/data/mockProducts";
import { IMG } from "@/data/images";

const perks = [
  { Icon: Gem, label: "Hand-finished by master karigars" },
  { Icon: Ruler, label: "Made to measure, two fittings included" },
  { Icon: Sparkles, label: "Numbered pieces, never repeated" },
];

export default function ExclusiveCollection() {
  const items = exclusiveCollection(4);

  return (
    <section className="bg-cream py-14 sm:py-16 lg:py-20" aria-label="Exclusive collection">
      <div className="ub-container">
        {/* ---------------------------- Banner ---------------------------- */}
        <div className="relative overflow-hidden rounded-2xl bg-brand-dark">
          <div className="absolute inset-0">
            <SmartImage
              src={IMG.editorial3}
              alt="Exclusive atelier collection"
              sizes="100vw"
              className="opacity-45"
            />
          </div>
          <div
            className="absolute inset-0 bg-gradient-to-r from-brand-dark via-brand-dark/85 to-brand-dark/40"
            aria-hidden="true"
          />

          <div className="relative grid gap-6 p-6 sm:p-10 lg:grid-cols-[1.15fr_1fr] lg:items-center lg:gap-12 lg:p-14">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-brand-pink/50 bg-brand-pink/15 px-3.5 py-1.5 text-[11px] font-semibold tracking-[0.2em] text-brand-pink-soft uppercase">
                <Crown className="h-3.5 w-3.5" aria-hidden="true" />
                Luxury Atelier
              </span>

              <h2 className="mt-4 text-2xl leading-tight font-semibold text-white text-balance sm:text-3xl lg:text-4xl">
                The Exclusive Collection
              </h2>

              <p className="mt-3 max-w-lg text-sm leading-relaxed text-white/70 sm:text-base">
                A curated wardrobe of couture pieces reserved for our private
                clients — heritage weaves, hand zardozi and made-to-measure
                silhouettes released in single-digit runs.
              </p>

              <ul className="mt-6 space-y-2.5">
                {perks.map(({ Icon, label }) => (
                  <li
                    key={label}
                    className="flex items-center gap-3 text-sm text-white/80"
                  >
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white/10">
                      <Icon className="h-4 w-4 text-brand-pink" aria-hidden="true" />
                    </span>
                    {label}
                  </li>
                ))}
              </ul>

              <div className="mt-7 flex flex-wrap gap-3">
                <Link
                  href="/premium-design-collection"
                  className="group inline-flex items-center gap-2 rounded-full bg-brand-pink px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-pink-dark"
                >
                  Explore the collection
                  <ArrowRight
                    className="h-4 w-4 transition-transform group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </Link>
                <Link
                  href="/track-order"
                  className="inline-flex items-center rounded-full border border-white/35 px-6 py-3 text-sm font-semibold text-white transition-colors hover:border-white hover:bg-white hover:text-brand-dark"
                >
                  Request an appointment
                </Link>
              </div>
            </div>

            {/* Stacked preview — hidden on small screens to keep the banner light */}
            <div className="hidden gap-4 lg:grid lg:grid-cols-2">
              <div className="relative aspect-[3/4] translate-y-5 overflow-hidden rounded-xl">
                <SmartImage
                  src={IMG.premium1}
                  alt="Bridal couture ensemble"
                  sizes="24vw"
                />
              </div>
              <div className="relative aspect-[3/4] -translate-y-5 overflow-hidden rounded-xl">
                <SmartImage
                  src={IMG.premium2}
                  alt="Signature drape gown"
                  sizes="24vw"
                />
              </div>
            </div>
          </div>
        </div>

        {/* --------------------------- Product row -------------------------- */}
        <div className="mt-8 grid grid-cols-2 gap-3 sm:mt-10 sm:gap-5 lg:grid-cols-4">
          {items.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              variant="luxury"
              sizes="(max-width: 640px) 48vw, (max-width: 1024px) 45vw, 23vw"
            />
          ))}
        </div>
      </div>
    </section>
  );
}

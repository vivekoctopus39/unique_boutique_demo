import SectionHeading from "@/components/ui/SectionHeading";
import ProductCard from "@/components/product/ProductCard";
import { newArrivals } from "@/data/mockProducts";

export default function NewArrivals() {
  const items = newArrivals(8);

  return (
    <section className="py-14 sm:py-16 lg:py-20" aria-label="New arrivals">
      <div className="ub-container">
        <SectionHeading
          eyebrow="Just landed"
          title="New Arrivals"
          description="Fresh off the loom and out of the atelier — the newest additions to the Unique Boutique wardrobe."
          ctaLabel="View all new in"
          ctaHref="/saree"
          align="center"
        />

        <div className="mt-8 grid grid-cols-2 gap-3 sm:mt-10 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
          {items.map((product, index) => (
            <ProductCard
              key={product.id}
              product={product}
              priority={index < 2}
              sizes="(max-width: 640px) 48vw, (max-width: 1024px) 31vw, 23vw"
            />
          ))}
        </div>
      </div>
    </section>
  );
}

import { Suspense } from "react";
import CategoryPageShell, {
  categoryMetadata,
} from "@/components/category/CategoryPageShell";
import PremiumCatalog from "@/components/category/PremiumCatalog";
import { getByCategory } from "@/lib/catalog";

export function generateMetadata() {
  return categoryMetadata("premium-design-collection");
}

export default async function PremiumDesignCollectionPage() {
  const products = await getByCategory("premium-design-collection");

  return (
    <CategoryPageShell slug="premium-design-collection" items={products}>
      {/* PremiumCatalog reads `?line=` via useSearchParams, so it needs a boundary. */}
      <Suspense
        fallback={
          <div className="ub-container py-16 text-sm text-ink-muted">
            Loading the atelier…
          </div>
        }
      >
        <PremiumCatalog products={products} />
      </Suspense>
    </CategoryPageShell>
  );
}

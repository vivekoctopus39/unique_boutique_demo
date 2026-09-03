import { Suspense } from "react";
import CategoryPageShell, {
  categoryMetadata,
} from "@/components/category/CategoryPageShell";
import PremiumCatalog from "@/components/category/PremiumCatalog";
import { getByCategory } from "@/data/mockProducts";

export const metadata = categoryMetadata("premium-design-collection");

export default function PremiumDesignCollectionPage() {
  return (
    <CategoryPageShell slug={"premium-design-collection"}>
      {/* PremiumCatalog reads `?line=` via useSearchParams, so it needs a boundary. */}
      <Suspense
        fallback={
          <div className="ub-container py-16 text-sm text-ink-muted">
            Loading the atelier…
          </div>
        }
      >
        <PremiumCatalog products={getByCategory("premium-design-collection")} />
      </Suspense>
    </CategoryPageShell>
  );
}

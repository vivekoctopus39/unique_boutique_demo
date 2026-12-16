import { Suspense } from "react";
import CategoryPageShell, {
  categoryMetadata,
} from "@/components/category/CategoryPageShell";
import SubcategoryCatalog from "@/components/category/SubcategoryCatalog";
import { INDO_WESTERN_SUBTYPES } from "@/data/mockProducts";
import { getByCategory } from "@/lib/catalog";

export function generateMetadata() {
  return categoryMetadata("indo-western");
}

export default async function IndoWesternPage() {
  const products = await getByCategory("indo-western");

  return (
    <CategoryPageShell slug="indo-western" items={products}>
      {/* SubcategoryCatalog reads `?type=` via useSearchParams, so it needs a boundary. */}
      <Suspense
        fallback={
          <div className="ub-container py-16 text-sm text-ink-muted">
            Loading indo western…
          </div>
        }
      >
        <SubcategoryCatalog products={products} subtypes={INDO_WESTERN_SUBTYPES} />
      </Suspense>
    </CategoryPageShell>
  );
}

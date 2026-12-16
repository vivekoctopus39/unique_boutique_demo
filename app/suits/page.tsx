import { Suspense } from "react";
import CategoryPageShell, {
  categoryMetadata,
} from "@/components/category/CategoryPageShell";
import SubcategoryCatalog from "@/components/category/SubcategoryCatalog";
import { SUIT_SUBTYPES } from "@/data/mockProducts";
import { getByCategory } from "@/lib/catalog";

export function generateMetadata() {
  return categoryMetadata("suits");
}

export default async function SuitsPage() {
  const products = await getByCategory("suits");

  return (
    <CategoryPageShell slug="suits" items={products}>
      {/* SubcategoryCatalog reads `?type=` via useSearchParams, so it needs a boundary. */}
      <Suspense
        fallback={
          <div className="ub-container py-16 text-sm text-ink-muted">
            Loading suits…
          </div>
        }
      >
        <SubcategoryCatalog products={products} subtypes={SUIT_SUBTYPES} />
      </Suspense>
    </CategoryPageShell>
  );
}

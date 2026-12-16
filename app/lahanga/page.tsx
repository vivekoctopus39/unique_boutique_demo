import { Suspense } from "react";
import CategoryPageShell, {
  categoryMetadata,
} from "@/components/category/CategoryPageShell";
import SubcategoryCatalog from "@/components/category/SubcategoryCatalog";
import { LAHANGA_SUBTYPES } from "@/data/mockProducts";
import { getByCategory } from "@/lib/catalog";

export function generateMetadata() {
  return categoryMetadata("lahanga");
}

export default async function LahangaPage() {
  const products = await getByCategory("lahanga");

  return (
    <CategoryPageShell slug="lahanga" items={products}>
      {/* SubcategoryCatalog reads `?type=` via useSearchParams, so it needs a boundary. */}
      <Suspense
        fallback={
          <div className="ub-container py-16 text-sm text-ink-muted">
            Loading lehengas…
          </div>
        }
      >
        <SubcategoryCatalog products={products} subtypes={LAHANGA_SUBTYPES} />
      </Suspense>
    </CategoryPageShell>
  );
}

import { Suspense } from "react";
import CategoryPageShell, {
  categoryMetadata,
} from "@/components/category/CategoryPageShell";
import SubcategoryCatalog from "@/components/category/SubcategoryCatalog";
import { LEHENGA_SUBTYPES } from "@/data/mockProducts";
import { getByCategory } from "@/lib/catalog";

export function generateMetadata() {
  return categoryMetadata("lehenga");
}

export default async function LehengaPage() {
  const products = await getByCategory("lehenga");

  return (
    <CategoryPageShell slug="lehenga" items={products}>
      {/* SubcategoryCatalog reads `?type=` via useSearchParams, so it needs a boundary. */}
      <Suspense
        fallback={
          <div className="ub-container py-16 text-sm text-ink-muted">
            Loading lehengas…
          </div>
        }
      >
        <SubcategoryCatalog products={products} subtypes={LEHENGA_SUBTYPES} />
      </Suspense>
    </CategoryPageShell>
  );
}

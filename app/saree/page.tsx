import { Suspense } from "react";
import CategoryPageShell, {
  categoryMetadata,
} from "@/components/category/CategoryPageShell";
import SubcategoryCatalog from "@/components/category/SubcategoryCatalog";
import { SAREE_SUBTYPES } from "@/data/mockProducts";
import { getByCategory } from "@/lib/catalog";

export function generateMetadata() {
  return categoryMetadata("saree");
}

export default async function SareePage() {
  const products = await getByCategory("saree");

  return (
    <CategoryPageShell slug="saree" items={products}>
      {/* SubcategoryCatalog reads `?type=` via useSearchParams, so it needs a boundary. */}
      <Suspense
        fallback={
          <div className="ub-container py-16 text-sm text-ink-muted">
            Loading sarees…
          </div>
        }
      >
        <SubcategoryCatalog products={products} subtypes={SAREE_SUBTYPES} />
      </Suspense>
    </CategoryPageShell>
  );
}

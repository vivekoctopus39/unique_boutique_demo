import { Suspense } from "react";
import CategoryPageShell, {
  categoryMetadata,
} from "@/components/category/CategoryPageShell";
import SuitsCatalog from "@/components/category/SuitsCatalog";
import { getByCategory } from "@/lib/catalog";

export function generateMetadata() {
  return categoryMetadata("suits");
}

export default async function SuitsPage() {
  const products = await getByCategory("suits");

  return (
    <CategoryPageShell slug="suits" items={products}>
      {/* SuitsCatalog reads `?type=` via useSearchParams, so it needs a boundary. */}
      <Suspense
        fallback={
          <div className="ub-container py-16 text-sm text-ink-muted">
            Loading suits…
          </div>
        }
      >
        <SuitsCatalog products={products} />
      </Suspense>
    </CategoryPageShell>
  );
}

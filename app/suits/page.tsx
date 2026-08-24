import { Suspense } from "react";
import CategoryPageShell, {
  categoryMetadata,
} from "@/components/category/CategoryPageShell";
import SuitsCatalog from "@/components/category/SuitsCatalog";
import { getByCategory } from "@/data/mockProducts";

export const metadata = categoryMetadata("suits");

export default function SuitsPage() {
  return (
    <CategoryPageShell slug="suits">
      {/* SuitsCatalog reads `?type=` via useSearchParams, so it needs a boundary. */}
      <Suspense
        fallback={
          <div className="ub-container py-16 text-sm text-ink-muted">
            Loading suits…
          </div>
        }
      >
        <SuitsCatalog products={getByCategory("suits")} />
      </Suspense>
    </CategoryPageShell>
  );
}

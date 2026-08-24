import CategoryPageShell, {
  categoryMetadata,
} from "@/components/category/CategoryPageShell";
import CategoryGrid from "@/components/category/CategoryGrid";
import { getByCategory } from "@/data/mockProducts";

export const metadata = categoryMetadata("premium-design-collection");

export default function PremiumDesignCollectionPage() {
  return (
    <CategoryPageShell slug={"premium-design-collection"}>
      <CategoryGrid products={getByCategory("premium-design-collection")} />
    </CategoryPageShell>
  );
}

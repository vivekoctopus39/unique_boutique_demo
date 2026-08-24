import CategoryPageShell, {
  categoryMetadata,
} from "@/components/category/CategoryPageShell";
import CategoryGrid from "@/components/category/CategoryGrid";
import { getByCategory } from "@/data/mockProducts";

export const metadata = categoryMetadata("indo-western");

export default function IndoWesternPage() {
  return (
    <CategoryPageShell slug={"indo-western"}>
      <CategoryGrid products={getByCategory("indo-western")} />
    </CategoryPageShell>
  );
}

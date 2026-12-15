import CategoryPageShell, {
  categoryMetadata,
} from "@/components/category/CategoryPageShell";
import CategoryGrid from "@/components/category/CategoryGrid";
import { getByCategory } from "@/lib/catalog";

export function generateMetadata() {
  return categoryMetadata("indo-western");
}

export default async function IndoWesternPage() {
  const products = await getByCategory("indo-western");

  return (
    <CategoryPageShell slug="indo-western" items={products}>
      <CategoryGrid products={products} />
    </CategoryPageShell>
  );
}

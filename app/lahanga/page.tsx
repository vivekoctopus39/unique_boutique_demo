import CategoryPageShell, {
  categoryMetadata,
} from "@/components/category/CategoryPageShell";
import CategoryGrid from "@/components/category/CategoryGrid";
import { getByCategory } from "@/lib/catalog";

export function generateMetadata() {
  return categoryMetadata("lahanga");
}

export default async function LahangaPage() {
  const products = await getByCategory("lahanga");

  return (
    <CategoryPageShell slug="lahanga" items={products}>
      <CategoryGrid products={products} />
    </CategoryPageShell>
  );
}

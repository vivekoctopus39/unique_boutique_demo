import CategoryPageShell, {
  categoryMetadata,
} from "@/components/category/CategoryPageShell";
import CategoryGrid from "@/components/category/CategoryGrid";
import { getByCategory } from "@/lib/catalog";

export function generateMetadata() {
  return categoryMetadata("saree");
}

export default async function SareePage() {
  const products = await getByCategory("saree");

  return (
    <CategoryPageShell slug="saree" items={products}>
      <CategoryGrid products={products} />
    </CategoryPageShell>
  );
}

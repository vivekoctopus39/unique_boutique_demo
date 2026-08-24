import CategoryPageShell, {
  categoryMetadata,
} from "@/components/category/CategoryPageShell";
import CategoryGrid from "@/components/category/CategoryGrid";
import { getByCategory } from "@/data/mockProducts";

export const metadata = categoryMetadata("saree");

export default function SareePage() {
  return (
    <CategoryPageShell slug={"saree"}>
      <CategoryGrid products={getByCategory("saree")} />
    </CategoryPageShell>
  );
}

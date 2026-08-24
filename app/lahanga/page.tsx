import CategoryPageShell, {
  categoryMetadata,
} from "@/components/category/CategoryPageShell";
import CategoryGrid from "@/components/category/CategoryGrid";
import { getByCategory } from "@/data/mockProducts";

export const metadata = categoryMetadata("lahanga");

export default function LahangaPage() {
  return (
    <CategoryPageShell slug={"lahanga"}>
      <CategoryGrid products={getByCategory("lahanga")} />
    </CategoryPageShell>
  );
}

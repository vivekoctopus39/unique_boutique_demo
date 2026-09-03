import type { CategorySlug } from "@/types";
import { IMG } from "./images";

export interface CategoryMeta {
  slug: CategorySlug;
  title: string;
  eyebrow: string;
  description: string;
  banner: string;
}

export const CATEGORY_META: Record<CategorySlug, CategoryMeta> = {
  saree: {
    slug: "saree",
    title: "Sarees",
    eyebrow: "Handloom & heritage",
    description:
      "Kanjivaram, Banarasi, Chanderi and organza drapes sourced straight from weaving clusters — six yards with a story behind them.",
    banner: IMG.editorial1,
  },
  suits: {
    slug: "suits",
    title: "Suits",
    eyebrow: "Everyday to festive",
    description:
      "Chikankari, hand block and embroidered sets across four silhouettes — filter by the fit you actually wear.",
    banner: IMG.editorial3,
  },
  "premium-design-collection": {
    slug: "premium-design-collection",
    title: "Premium Design Collection",
    eyebrow: "The atelier",
    description:
      "Every section in its couture edition — premium sarees, suits, indo western and lahanga. Made to measure, hand finished, numbered and never repeated.",
    banner: IMG.editorial2,
  },
  "indo-western": {
    slug: "indo-western",
    title: "Indo Western",
    eyebrow: "Fusion silhouettes",
    description:
      "Cape drapes, dhoti jumpsuits and pre-draped sarees built for sangeets, cocktails and everything in between.",
    banner: IMG.editorial4,
  },
  lahanga: {
    slug: "lahanga",
    title: "Lahanga",
    eyebrow: "Bridal & festive",
    description:
      "From mehendi lime to bridal scarlet — lehengas in raw silk, organza and tissue brocade, cut to your measurements.",
    banner: IMG.lehenga1,
  },
};

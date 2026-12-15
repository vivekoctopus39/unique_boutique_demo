import type { Gender, PreferredSize } from "@/types";

export const GENDER_OPTIONS: { value: Gender; label: string }[] = [
  { value: "women", label: "Women" },
  { value: "men", label: "Men" },
  { value: "other", label: "Other" },
];

export const PREFERRED_SIZES: PreferredSize[] = ["XS", "S", "M", "L", "XL", "XXL", "Free Size"];

export function isGender(value: unknown): value is Gender {
  return GENDER_OPTIONS.some((option) => option.value === value);
}

export function isPreferredSize(value: unknown): value is PreferredSize {
  return PREFERRED_SIZES.some((size) => size === value);
}

"use client";

import { use } from "react";
import ProductForm from "../ProductForm.jsx";

export default function EditProductPage({ params }) {
  const { id } = use(params);
  return <ProductForm id={id} />;
}

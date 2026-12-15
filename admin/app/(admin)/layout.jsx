"use client";

import { useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useAuth } from "../../src/auth.jsx";
import AdminLayout from "../../src/layout/AdminLayout.jsx";

export default function ProtectedLayout({ children }) {
  const { admin } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (admin === null) {
      router.replace(`/login?from=${encodeURIComponent(pathname)}`);
    }
  }, [admin, pathname, router]);

  if (admin === undefined) return <div className="loading">Loading…</div>;
  if (admin === null) return null;

  return <AdminLayout>{children}</AdminLayout>;
}

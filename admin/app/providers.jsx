"use client";

import { AuthProvider } from "../src/auth.jsx";
import { ToastProvider } from "../src/components/ui.jsx";

export default function Providers({ children }) {
  return (
    <AuthProvider>
      <ToastProvider>{children}</ToastProvider>
    </AuthProvider>
  );
}

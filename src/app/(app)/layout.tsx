import type { ReactNode } from "react";
import { AuthProvider } from "@/lib/auth-context";

// Everything that needs a signed-in user lives under this layout, so public menu
// pages never download the Firebase Auth code.
export default function AppLayout({ children }: { children: ReactNode }) {
  return <AuthProvider>{children}</AuthProvider>;
}

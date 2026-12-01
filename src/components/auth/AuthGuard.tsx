import type { ReactNode } from "react";
import { useAuthStore } from "@/stores/authStore";
import AuthPage from "./AuthPage";

export default function AuthGuard({ children }: { children: ReactNode }) {
  const status = useAuthStore((s) => s.status);
  if (status === "unknown")
    return (
      <div className="grid h-screen place-items-center text-muted-foreground">
        Loading…
      </div>
    );
  if (status === "anonymous") return <AuthPage />;
  return <>{children}</>;
}

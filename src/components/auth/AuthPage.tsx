// src/components/auth/AuthPage.tsx
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import LoginForm from "./Loginform";
import RegisterForm from "./RegisterForm";

export default function AuthPage() {
  const [mode, setMode] = useState<"login" | "register">("login");
  const isLogin = mode === "login";

  return (
    <div className="grid h-screen place-items-center">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>{isLogin ? "Sign in" : "Create account"}</CardTitle>
          <CardDescription>
            {isLogin ? "Welcome back." : "Start building workflows."}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-2">
          {isLogin ? <LoginForm /> : <RegisterForm />}
          <Button type="button" variant="link" onClick={() => setMode(isLogin ? "register" : "login")}>
            {isLogin ? "No account? Register" : "Have an account? Sign in"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
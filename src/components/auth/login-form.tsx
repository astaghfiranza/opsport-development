"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { OpsPortLogo } from "@/components/brand/opsport-logo";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Banner } from "@/components/ui/banner";

export function LoginForm({ showDemo }: { showDemo: boolean }) {
  const router = useRouter();
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = (await res.json()) as { error?: string; redirectTo?: string };
      if (!res.ok) {
        setError(data.error ?? "Sign in failed. Please check your credentials.");
        setLoading(false);
        return;
      }

      router.push(data.redirectTo ?? "/app");
      router.refresh();
    } catch {
      setError("Network error while signing in. Please try again.");
      setLoading(false);
    }
  }

  function fillDemo(demoEmail: string) {
    setEmail(demoEmail);
    setPassword("password123");
    setError(null);
  }

  return (
    <div className="min-h-screen bg-ops-bg flex flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-md space-y-6">
        <div className="flex flex-col items-center text-center gap-2">
          <OpsPortLogo size={34} />
          <p className="text-sm text-ops-text-muted">
            Sign in to manage your attendance, leave, and team operations.
          </p>
        </div>

        <Card>
          <CardHeader>
            <div>
              <CardTitle className="text-xl">Sign in to OpsPort</CardTitle>
              <CardDescription>Use your company email and password.</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {error && <Banner variant="error">{error}</Banner>}

            <form onSubmit={handleSubmit} className="space-y-4">
              <Input
                label="Email"
                type="email"
                autoComplete="email"
                required
                placeholder="you@opsport.app"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <Input
                label="Password"
                type="password"
                autoComplete="current-password"
                required
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />

              <Button type="submit" size="lg" className="w-full" loading={loading}>
                Sign In
              </Button>
            </form>

            {showDemo && (
              <div className="border-t border-ops-border/70 pt-4 space-y-2">
                <p className="text-xs font-medium text-ops-text-muted">Demo Accounts (Local Dev)</p>
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    type="button"
                    variant="soft"
                    size="sm"
                    onClick={() => fillDemo("aththar@opsport.app")}
                  >
                    User (Aththar)
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => fillDemo("asta@opsport.app")}
                  >
                    Admin/HR (Asta)
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { AlertCircle, Check, Terminal, UserPlus } from "lucide-react";
import { GitHubIcon, GoogleIcon } from "@/components/brand/ProviderIcons";
import type { OAuthProviderStatus } from "@/lib/auth.config";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/Card";
import { Keycap } from "@/components/ui/Keycap";

export function RegisterForm({
  oauthStatus,
}: {
  oauthStatus: OAuthProviderStatus;
}) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  const hasMinLen = password.length >= 8;
  const hasLetter = /[a-zA-Z]/.test(password);
  const hasDigit = /[0-9]/.test(password);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMessage(null);
    setFieldErrors({});
    setSubmitting(true);

    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          username: username.trim().toLowerCase(),
          email: email.trim().toLowerCase(),
          password,
        }),
      });

      const payload = await response.json();
      if (!response.ok) {
        setErrorMessage(payload.error || "Registration failed.");
        if (payload.fieldErrors) {
          setFieldErrors(payload.fieldErrors);
        }
        return;
      }

      const loginResult = await signIn("credentials", {
        identifier: payload.user.email,
        password,
        redirect: false,
      });

      if (loginResult && !loginResult.error) {
        router.push(`/u/${payload.user.username}`);
        router.refresh();
      } else {
        router.push("/login");
      }
    } catch {
      setErrorMessage("Network error while creating your account.");
    } finally {
      setSubmitting(false);
    }
  }

  const hasAnyOAuth = oauthStatus.google || oauthStatus.github;

  return (
    <Card className="w-full max-w-md border-line-strong shadow-xl">
      <CardHeader className="space-y-1">
        <div className="flex items-center justify-between">
          <div className="inline-flex items-center gap-2 font-mono text-xs text-orange">
            <Terminal className="h-3.5 w-3.5" aria-hidden="true" />
            <span>ACCOUNT // PROVISION</span>
          </div>
          <Keycap accent="orange">REGISTER</Keycap>
        </div>
        <CardTitle className="text-xl">Enter the Hell</CardTitle>
        <CardDescription>
          Claim your unique handle and initialize your competitive profile.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-5">
        {errorMessage && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-md border border-crimson/50 bg-[var(--accent-crimson-soft)] p-3 text-xs text-crimson"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            name="name"
            label="Display Name"
            placeholder="Ada Lovelace"
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            error={fieldErrors.name?.[0]}
            required
          />

          <Input
            name="username"
            label="Unique Handle"
            placeholder="zero_day_ada"
            autoComplete="username"
            mono
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            hint="3-24 chars: letters, numbers, underscores, hyphens."
            error={fieldErrors.username?.[0]}
            required
          />

          <Input
            name="email"
            type="email"
            label="Email Address"
            placeholder="ada@ctrlhell.dev"
            autoComplete="email"
            mono
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={fieldErrors.email?.[0]}
            required
          />

          <div className="space-y-2">
            <Input
              name="password"
              type="password"
              label="Password"
              placeholder="••••••••••••"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              error={fieldErrors.password?.[0]}
              required
            />
            <div className="flex flex-wrap gap-3 font-mono text-[11px]">
              <span className={hasMinLen ? "text-emerald-500 flex items-center gap-1" : "text-ink-muted flex items-center gap-1"}>
                <Check className="h-3 w-3" /> 8+ chars
              </span>
              <span className={hasLetter ? "text-emerald-500 flex items-center gap-1" : "text-ink-muted flex items-center gap-1"}>
                <Check className="h-3 w-3" /> 1 letter
              </span>
              <span className={hasDigit ? "text-emerald-500 flex items-center gap-1" : "text-ink-muted flex items-center gap-1"}>
                <Check className="h-3 w-3" /> 1 number
              </span>
            </div>
          </div>

          <Button
            type="submit"
            className="w-full font-mono text-xs uppercase tracking-wider"
            loading={submitting}
          >
            <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
            Initialize Account
          </Button>
        </form>

        {hasAnyOAuth && (
          <div className="space-y-3 pt-1">
            <div className="relative flex items-center justify-center">
              <span className="h-px w-full bg-line" />
              <span className="bg-surface px-2.5 font-mono text-[11px] text-ink-muted">
                OR
              </span>
              <span className="h-px w-full bg-line" />
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {oauthStatus.github && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => signIn("github", { redirectTo: "/settings" })}
                  className="font-mono text-xs"
                >
                  <GitHubIcon className="h-4 w-4" />
                  GitHub
                </Button>
              )}
              {oauthStatus.google && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => signIn("google", { redirectTo: "/settings" })}
                  className="font-mono text-xs"
                >
                  <GoogleIcon className="h-4 w-4" />
                  Google
                </Button>
              )}
            </div>
          </div>
        )}

        <div className="border-t border-line pt-4 text-center text-xs text-ink-secondary">
          Already have credentials?{" "}
          <Link
            href="/login"
            className="font-mono font-medium text-crimson hover:underline"
          >
            Sign in
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}

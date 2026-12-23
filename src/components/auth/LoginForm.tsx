"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { AlertCircle, Lock, Terminal } from "lucide-react";
import { GitHubIcon, GoogleIcon } from "@/components/brand/ProviderIcons";
import type { OAuthProviderStatus } from "@/lib/auth.config";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/Card";
import { Keycap } from "@/components/ui/Keycap";

export function LoginForm({
  oauthStatus,
  callbackUrl,
  initialError,
}: {
  oauthStatus: OAuthProviderStatus;
  callbackUrl?: string;
  initialError?: string;
}) {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [oauthPending, setOauthPending] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(
    initialError === "Suspended"
      ? "This account has been suspended by an administrator."
      : initialError === "OAuthAccountNotLinked"
        ? "An account already exists with this email using another sign-in method."
        : initialError
          ? "Authentication failed. Please check your credentials and try again."
          : null,
  );

  const safeRedirect =
    callbackUrl && callbackUrl.startsWith("/") && !callbackUrl.startsWith("//")
      ? callbackUrl
      : "/";

  async function handleCredentialsSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMessage(null);

    if (!identifier.trim() || !password) {
      setErrorMessage("Enter both your email/username and password.");
      return;
    }

    setSubmitting(true);
    try {
      const result = await signIn("credentials", {
        identifier: identifier.trim(),
        password,
        redirect: false,
      });

      if (!result || result.error) {
        setErrorMessage("Invalid email/username or password.");
        return;
      }

      router.push(safeRedirect);
      router.refresh();
    } catch {
      setErrorMessage("Unable to verify credentials right now.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleOAuth(provider: "google" | "github") {
    setOauthPending(provider);
    await signIn(provider, { redirectTo: safeRedirect });
  }

  const hasAnyOAuth = oauthStatus.google || oauthStatus.github;

  return (
    <Card className="w-full max-w-md border-line-strong shadow-xl">
      <CardHeader className="space-y-1">
        <div className="flex items-center justify-between">
          <div className="inline-flex items-center gap-2 font-mono text-xs text-crimson">
            <Terminal className="h-3.5 w-3.5" aria-hidden="true" />
            <span>AUTH // SESSION INIT</span>
          </div>
          <Keycap accent="crimson">SIGN IN</Keycap>
        </div>
        <CardTitle className="text-xl">Return to the Terminal</CardTitle>
        <CardDescription>
          Sign in with your email, handle, or configured provider.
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

        <form onSubmit={handleCredentialsSubmit} className="space-y-4">
          <Input
            name="identifier"
            label="Email or Username"
            placeholder="coder@ctrlhell.dev or handle"
            autoComplete="username"
            mono
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            required
          />

          <Input
            name="password"
            type="password"
            label="Password"
            placeholder="••••••••••••"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          <Button
            type="submit"
            className="w-full font-mono text-xs uppercase tracking-wider"
            loading={submitting}
          >
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            Authenticate
          </Button>
        </form>

        {hasAnyOAuth ? (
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
                  loading={oauthPending === "github"}
                  onClick={() => handleOAuth("github")}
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
                  loading={oauthPending === "google"}
                  onClick={() => handleOAuth("google")}
                  className="font-mono text-xs"
                >
                  <GoogleIcon className="h-4 w-4" />
                  Google
                </Button>
              )}
            </div>
          </div>
        ) : (
          <p className="rounded border border-line bg-code px-3 py-2 font-mono text-[11px] text-ink-muted">
            OAuth providers (Google / GitHub) activate automatically when keys
            are configured in <code className="text-ink-secondary">.env</code>.
          </p>
        )}

        <div className="border-t border-line pt-4 text-center text-xs text-ink-secondary">
          New to Ctrl+Hell?{" "}
          <Link
            href="/register"
            className="font-mono font-medium text-orange hover:underline"
          >
            Create an account
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}

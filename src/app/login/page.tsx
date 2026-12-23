import type { Metadata } from "next";
import { getOAuthProviderStatus } from "@/lib/auth.config";
import { LoginForm } from "@/components/auth/LoginForm";

export const metadata: Metadata = {
  title: "Sign In",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string; error?: string }>;
}) {
  const params = await searchParams;
  const oauthStatus = getOAuthProviderStatus();

  return (
    <div className="bg-terminal-grid flex min-h-[calc(100vh-8rem)] items-center justify-center px-4 py-12">
      <LoginForm
        oauthStatus={oauthStatus}
        callbackUrl={params.callbackUrl}
        initialError={params.error}
      />
    </div>
  );
}

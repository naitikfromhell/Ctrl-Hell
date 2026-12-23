import type { Metadata } from "next";
import { getOAuthProviderStatus } from "@/lib/auth.config";
import { RegisterForm } from "@/components/auth/RegisterForm";

export const metadata: Metadata = {
  title: "Register",
};

export default function RegisterPage() {
  const oauthStatus = getOAuthProviderStatus();

  return (
    <div className="bg-terminal-grid flex min-h-[calc(100vh-8rem)] items-center justify-center px-4 py-12">
      <RegisterForm oauthStatus={oauthStatus} />
    </div>
  );
}

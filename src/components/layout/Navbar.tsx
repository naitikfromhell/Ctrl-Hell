"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut, Menu, Settings, ShieldAlert, User as UserIcon, X } from "lucide-react";
import type { UserRole } from "@prisma/client";
import { CtrlHellLogo } from "@/components/brand/CtrlHellLogo";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { GlobalSearchModal } from "@/components/layout/GlobalSearchModal";
import { NotificationBell } from "@/components/layout/NotificationBell";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { logoutAction } from "@/app/actions/auth";
import { cn } from "@/lib/utils";

export interface NavbarUser {
  id: string;
  name: string | null;
  username: string | null;
  email: string | null;
  role: UserRole;
}

export function Navbar({ user }: { user: NavbarUser | null }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks = [
    { href: "/", label: "Overview" },
    ...(user ? [{ href: "/dashboard", label: "Dashboard" }] : []),
    { href: "/problems", label: "Problems" },
    { href: "/contests", label: "Contests" },
    { href: "/roadmaps", label: "Roadmaps" },
    { href: "/leaderboard", label: "Leaderboard" },
    { href: "/compiler", label: "Compiler" },
    { href: "/design-system", label: "Design System" },
    ...(user?.role === "ADMIN" ? [{ href: "/admin", label: "Admin" }] : []),
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-canvas/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-4 lg:gap-6">
          <Link
            href="/"
            className="focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-crimson rounded"
          >
            <CtrlHellLogo size="sm" />
          </Link>

          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-1">
            {navLinks.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "rounded-md px-2.5 py-1.5 font-mono text-xs font-medium whitespace-nowrap transition-colors",
                    active
                      ? "bg-elevated text-ink border border-line-strong"
                      : "text-ink-secondary hover:bg-elevated/60 hover:text-ink",
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="hidden md:flex items-center gap-2">
          <GlobalSearchModal />
          {user && <NotificationBell />}
          <ThemeToggle />

          {user ? (
            <div className="flex items-center gap-2 border-l border-line pl-2.5">
              <Link
                href={user.username ? `/u/${user.username}` : "/settings"}
                className="inline-flex h-9 items-center gap-2 rounded-md border border-line bg-surface px-3 font-mono text-xs text-ink transition-colors hover:border-line-strong"
              >
                <UserIcon className="h-3.5 w-3.5 text-crimson" aria-hidden="true" />
                <span>@{user.username ?? "coder"}</span>
                {user.role === "ADMIN" && (
                  <Badge variant="crimson" className="px-1.5 py-0 text-[10px]">
                    <ShieldAlert className="mr-0.5 inline h-2.5 w-2.5" />
                    ADMIN
                  </Badge>
                )}
              </Link>
              <Link
                href="/settings"
                aria-label="Account settings"
                className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-line bg-surface text-ink-secondary transition-colors hover:border-line-strong hover:text-ink"
              >
                <Settings className="h-4 w-4" aria-hidden="true" />
              </Link>
              <form action={logoutAction}>
                <Button
                  type="submit"
                  variant="ghost"
                  size="sm"
                  aria-label="Sign out"
                  className="h-9 px-2.5 font-mono text-xs"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Exit</span>
                </Button>
              </form>
            </div>
          ) : (
            <div className="flex items-center gap-2 border-l border-line pl-2.5">
              <Link
                href="/login"
                className="inline-flex h-9 items-center rounded-md border border-line-strong bg-surface px-3.5 font-mono text-xs font-medium text-ink transition-colors hover:bg-elevated"
              >
                Sign In
              </Link>
              <Link
                href="/register"
                className="inline-flex h-9 items-center rounded-md border border-crimson bg-crimson px-3.5 font-mono text-xs font-medium text-white shadow-[inset_0_-2px_0_rgba(0,0,0,0.28)] transition-colors hover:bg-crimson-hover"
              >
                Enter the Hell
              </Link>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 md:hidden">
          <GlobalSearchModal />
          {user && <NotificationBell />}
          <ThemeToggle />
          <button
            type="button"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-line bg-surface text-ink cursor-pointer"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-line bg-surface px-4 py-4 md:hidden">
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1.5">
            {navLinks.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "rounded-md px-3 py-2 font-mono text-xs font-medium",
                    active
                      ? "bg-elevated text-ink border border-line-strong"
                      : "text-ink-secondary hover:bg-elevated/60",
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="mt-4 border-t border-line pt-4">
            {user ? (
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs text-ink-secondary">
                  Signed in as <strong className="text-ink">@{user.username ?? "coder"}</strong>
                </span>
                <form action={logoutAction}>
                  <Button type="submit" variant="outline" size="sm">
                    <LogOut className="h-3.5 w-3.5" />
                    Sign Out
                  </Button>
                </form>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex h-9 items-center justify-center rounded-md border border-line-strong bg-code font-mono text-xs font-medium text-ink"
                >
                  Sign In
                </Link>
                <Link
                  href="/register"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex h-9 items-center justify-center rounded-md bg-crimson font-mono text-xs font-medium text-white"
                >
                  Enter the Hell
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

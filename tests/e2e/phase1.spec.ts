import { test, expect } from "@playwright/test";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const createdEmails: string[] = [];

test.afterAll(async () => {
  if (createdEmails.length > 0) {
    await prisma.user.deleteMany({
      where: { email: { in: createdEmails } },
    });
  }
  await prisma.$disconnect();
});

test.describe("Phase 1 End-to-End Platform Verification", () => {
  test("home page renders brand identity, live health probe, security headers, and zero console errors", async ({
    page,
    request,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("pageerror", (err) => pageErrors.push(err.message));

    const healthRes = await request.get("/api/health");
    expect(healthRes.status()).toBe(200);
    const healthJson = await healthRes.json();
    expect(healthJson.status).toBe("ok");
    expect(healthJson.services.postgres.status).toBe("up");
    expect(healthJson.services.redis.status).toBe("up");

    const homeRes = await page.goto("/");
    expect(homeRes?.headers()["x-frame-options"]).toBe("DENY");
    expect(homeRes?.headers()["x-content-type-options"]).toBe("nosniff");

    await expect(
      page.getByRole("heading", { name: /Enter the Hell\.\s*Master the Code\./ }),
    ).toBeVisible();
    await expect(page.getByText("postgres.primary")).toBeVisible();
    await expect(page.getByText("redis.queue_cache")).toBeVisible();
    await expect(page.getByText("INFRA READY")).toBeVisible();

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(overflow).toBe(false);
    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test("design system interactive controls and light/dark theme persistence", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    await page.goto("/design-system");
    await expect(
      page.getByRole("heading", { name: "Ctrl+Hell Visual Architecture" }),
    ).toBeVisible();

    await page.getByRole("button", { name: "Trigger Toast" }).click();
    await expect(page.getByText("Primary Action Triggered")).toBeVisible();

    await page.getByRole("tab", { name: "main.rs" }).click();
    await expect(page.getByText("std::io")).toBeVisible();

    // Verify default dark mode, toggle to light, reload, and verify persistence
    await expect(page.locator("html")).toHaveClass(/dark/);
    await page.getByRole("button", { name: "Switch to light mode" }).click();
    await expect(page.locator("html")).not.toHaveClass(/dark/);

    await page.reload();
    await expect(page.locator("html")).not.toHaveClass(/dark/);

    // Restore dark mode
    await page.getByRole("button", { name: "Switch to dark mode" }).click();
    await expect(page.locator("html")).toHaveClass(/dark/);
    expect(consoleErrors).toEqual([]);
  });

  test("protects settings, admin API, registration, profile privacy, and login", async ({
    page,
    request,
    browser,
  }) => {
    // 1. Unauthenticated guards
    const unauthAdmin = await request.get("/api/admin/health");
    expect(unauthAdmin.status()).toBe(401);

    const unauthProfile = await request.get("/api/profile");
    expect(unauthProfile.status()).toBe(401);

    await page.goto("/settings");
    await expect(page).toHaveURL(/\/login\?callbackUrl=%2Fsettings/);

    // 2. Register new user
    const suffix = Date.now().toString(36);
    const handle = `e2e_${suffix}`;
    const email = `e2e_${suffix}@ctrlhell.dev`;
    const password = "E2eUserPass1";
    createdEmails.push(email);

    await page.goto("/register");
    await page.getByLabel("Display Name").fill("E2E Developer");
    await page.getByLabel("Unique Handle").fill(handle);
    await page.getByLabel("Email Address").fill(email);
    await page.getByLabel("Password").fill(password);
    await page.getByRole("button", { name: "Initialize Account" }).click();

    await expect(page).toHaveURL(new RegExp(`/u/${handle}$`));

    // Verify duplicate email/username registration returns 409 Conflict
    const dupRes = await request.post("/api/auth/register", {
      data: {
        name: "Duplicate",
        username: handle,
        email,
        password,
      },
    });
    expect(dupRes.status()).toBe(409);

    await expect(
      page.getByRole("heading", { name: "E2E Developer" }),
    ).toBeVisible();
    await expect(page.getByText(`@${handle}`).first()).toBeVisible();
    await expect(page.getByText("Tier 1: Rookie")).toBeVisible();

    // 3. Regular USER must be denied /api/admin/health (RBAC 403)
    const userAdminProbe = await page.request.get("/api/admin/health");
    expect(userAdminProbe.status()).toBe(403);

    // 4. Update profile & toggle private visibility + save preferences
    await page.getByRole("link", { name: "Edit Settings" }).click();
    await expect(page).toHaveURL(/\/settings$/);

    await page.getByLabel("Developer Bio").fill("E2E verified bio");
    await page.getByLabel("Location").fill("Obsidian Node");
    await page.getByRole("switch", { name: "Public Profile Visibility" }).click();
    await page.getByRole("button", { name: "Save Profile" }).click();
    await expect(page.getByText("Profile updated")).toBeVisible();

    await page.getByRole("tab", { name: "Editor & Preferences" }).click();
    await page.getByLabel("Default Language").selectOption("RUST");
    await page.getByRole("button", { name: "Save Preferences" }).click();
    await expect(page.getByText("Preferences saved")).toBeVisible();

    // Rotate password and verify login with new password
    await page.getByRole("tab", { name: "Security & Access" }).click();
    await page.getByLabel("Current Password").fill(password);
    await page.getByLabel("New Password").fill("RotatedPass2");
    await page.getByRole("button", { name: "Rotate Password" }).click();
    await expect(page.getByText("Credentials updated")).toBeVisible();

    // Sign out
    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page).toHaveURL(/\/$/);

    // 5. Verify private profile is blocked for anonymous viewer
    await page.goto(`/u/${handle}`);
    await expect(page.getByText("Private Developer Dossier")).toBeVisible();
    await expect(page.getByText("E2E verified bio")).toHaveCount(0);

    const anonProfileApi = await request.get(`/api/users/${handle}`);
    expect(anonProfileApi.status()).toBe(403);

    // 6. Test failed login error then valid username login
    await page.goto("/login");
    await page.getByLabel("Email or Username").fill(handle);
    await page.getByLabel("Password").fill("WrongPass999");
    await page.getByRole("button", { name: "Authenticate" }).click();
    await expect(
      page.getByText("Invalid email/username or password."),
    ).toBeVisible();

    await page.getByLabel("Password").fill("RotatedPass2");
    await page.getByRole("button", { name: "Authenticate" }).click();
    await expect(page).toHaveURL(/\/$/);

    await page.goto(`/u/${handle}`);
    await expect(page.getByText("E2E verified bio")).toBeVisible();
    await expect(page.getByText("Obsidian Node")).toBeVisible();
    await expect(page.getByText("PRIVATE", { exact: true })).toBeVisible();

    // 7. Admin RBAC verification in isolated browser context
    const adminContext = await browser.newContext();
    const adminPage = await adminContext.newPage();
    await adminPage.goto("/login");
    await adminPage
      .getByLabel("Email or Username")
      .fill(process.env.SEED_ADMIN_EMAIL || "admin@ctrlhell.dev");
    await adminPage
      .getByLabel("Password")
      .fill(process.env.SEED_ADMIN_PASSWORD || "ChangeMe!CtrlHell2026");
    await adminPage.getByRole("button", { name: "Authenticate" }).click();
    await expect(adminPage).toHaveURL(/\/$/);

    const adminHealth = await adminPage.request.get("/api/admin/health");
    expect(adminHealth.status()).toBe(200);
    const adminJson = await adminHealth.json();
    expect(adminJson.role).toBe("ADMIN");

    // Admin can inspect private profile
    await adminPage.goto(`/u/${handle}`);
    await expect(adminPage.getByText("E2E verified bio")).toBeVisible();
    await adminContext.close();
  });

  test("responsive mobile layout (390x844) renders cleanly without horizontal overflow", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });

    for (const route of ["/", "/design-system", "/login", "/register"]) {
      await page.goto(route);
      const hasOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(hasOverflow, `Overflow detected on ${route}`).toBe(false);
    }

    await page.goto("/");
    await page.getByRole("button", { name: "Open menu" }).click();
    const mobileNav = page.getByRole("navigation", {
      name: "Mobile navigation",
    });
    await expect(mobileNav).toBeVisible();
    await expect(
      mobileNav.getByRole("link", { name: "Design System" }),
    ).toBeVisible();
  });
});

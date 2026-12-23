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

test.describe("Phase 7 End-to-End RBAC, Custom Problems & Platform Health", () => {
  test("verifies 401/403 across all admin endpoints, custom problem execution in Docker, and live health metadata", async ({
    page,
    request,
  }) => {
    const consoleErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    // 1. Live health endpoint reports current architecture cleanly
    const healthRes = await request.get("/api/health");
    expect(healthRes.status()).toBe(200);
    const health = (await healthRes.json()) as {
      status: string;
      phase: number;
      services: { postgres: { status: string }; redis: { status: string } };
    };
    expect(health.status).toBe("ok");
    expect(health.phase).toBe(7);

    // 2. Unauthenticated requests receive 401 across all admin API routes
    const adminEndpoints = [
      "/api/admin/health",
      "/api/admin/problems",
      "/api/admin/users",
      "/api/admin/contests",
      "/api/admin/submissions/flagged",
      "/api/admin/announcements",
    ];
    for (const endpoint of adminEndpoints) {
      const r = await request.get(endpoint);
      expect(r.status(), `Expected 401 for unauth ${endpoint}`).toBe(401);
    }

    // 3. Register standard user and confirm 403 across all admin endpoints
    const uniq = Date.now().toString(36);
    const email = `p7-e2e-${uniq}@ctrlhell.dev`;
    const handle = `p7_e2e_${uniq}`;
    createdEmails.push(email);

    await page.goto("/register");
    await page.getByLabel("Display Name").fill("Phase Seven Auditor");
    await page.getByLabel("Unique Handle").fill(handle);
    await page.getByLabel("Email Address").fill(email);
    await page.getByLabel("Password").fill("Phase7Strong!Password");
    await page.getByRole("button", { name: "Initialize Account" }).click();
    await page.waitForURL(new RegExp(`/u/${handle}`), { timeout: 15_000 });

    for (const endpoint of adminEndpoints) {
      const r = await page.request.get(endpoint);
      expect(r.status(), `Expected 403 for USER ${endpoint}`).toBe(403);
    }

    // 4. Author a custom problem and verify it launches and executes cleanly in Docker judge
    await page.goto("/problems/custom");
    await page.getByPlaceholder("Custom Two-Sum Drill").fill(`Sum Check ${uniq}`);
    await page
      .getByPlaceholder("Describe the problem clearly...")
      .fill("Read two space-separated integers and print their sum.");
    await page.getByRole("button", { name: "Create & Launch Workspace" }).click();
    await page.waitForURL(/\/problems\/custom-/, { timeout: 10_000 });

    await page.waitForFunction(() =>
      Boolean(
        (
          window as unknown as {
            monaco?: { editor?: { getModels?: () => unknown[] } };
          }
        ).monaco?.editor?.getModels?.().length,
      ),
    );
    await page.getByLabel("Solution Language").selectOption("PYTHON");
    await page.waitForFunction(() => {
      const w = window as unknown as {
        monaco?: { editor: { getModels: () => Array<{ getValue: () => string }> } };
      };
      const models = w.monaco?.editor.getModels() ?? [];
      return models.some((m) => m.getValue().includes("def solve()"));
    });
    await page.evaluate(() => {
      const w = window as unknown as {
        monaco?: { editor: { getModels: () => Array<{ setValue: (v: string) => void }> } };
      };
      const models = w.monaco?.editor.getModels() ?? [];
      if (models.length > 0) {
        models[models.length - 1].setValue(
          `a, b = map(int, input().split())\nprint(a + b)\n`,
        );
      }
    });
    await page.getByRole("button", { name: "Submit" }).click();
    await expect(page.getByText("1/1 passed")).toBeVisible({ timeout: 25_000 });

    expect(consoleErrors).toEqual([]);
  });
});

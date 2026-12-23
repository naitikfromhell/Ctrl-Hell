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

test.describe("Phase 6 HellBot AI Mentor Integration", () => {
  test("enforces auth, shows honest unavailable state when unconfigured, switches English/Hinglish, and supports Compiler + Problem workspaces", async ({
    page,
    request,
  }) => {
    const consoleErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    // 1. Unauthenticated API checks
    const statusRes = await request.get("/api/hellbot/status");
    expect(statusRes.status()).toBe(200);
    const statusJson = (await statusRes.json()) as { available: boolean };
    expect(statusJson.available).toBe(false);

    const unauthAssist = await request.post("/api/hellbot/assist", {
      data: {
        mode: "explain_error",
        programmingLanguage: "PYTHON",
        code: "print(1)",
      },
    });
    expect(unauthAssist.status()).toBe(401);

    // 2. Register user & verify authenticated 503 AI_PROVIDER_UNCONFIGURED
    const uniq = Date.now().toString(36);
    const email = `p6-e2e-${uniq}@ctrlhell.dev`;
    const handle = `p6_e2e_${uniq}`;
    createdEmails.push(email);

    await page.goto("/register");
    await page.getByLabel("Display Name").fill("Phase Six Coder");
    await page.getByLabel("Unique Handle").fill(handle);
    await page.getByLabel("Email Address").fill(email);
    await page.getByLabel("Password").fill("Phase6Strong!Password");
    await page.getByRole("button", { name: "Initialize Account" }).click();
    await page.waitForURL(new RegExp(`/u/${handle}`), { timeout: 15_000 });

    const authAssist = await page.request.post("/api/hellbot/assist", {
      data: {
        mode: "explain_error",
        assistantLanguage: "HINGLISH",
        programmingLanguage: "PYTHON",
        code: "print(x)",
      },
    });
    expect(authAssist.status()).toBe(503);
    const assistErr = (await authAssist.json()) as { code?: string };
    expect(assistErr.code).toBe("AI_PROVIDER_UNCONFIGURED");

    // 3. Verify HellBot tab inside Problem IDE
    await page.goto("/problems/signal-harmonic-gcd");
    await page.getByRole("button", { name: "HellBot" }).click();
    await expect(page.getByText("HellBot AI Functionality Unavailable")).toBeVisible();
    await expect(page.getByText("No simulated replies are generated.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Explain Error" })).toBeDisabled();

    // Switch English / Hinglish
    await page.getByRole("button", { name: "Hinglish" }).click();
    await expect(
      page.getByPlaceholder("Ask HellBot in English or Hinglish..."),
    ).toBeVisible();

    // 4. Verify HellBot drawer inside Compiler workspace
    await page.goto("/compiler");
    await page.getByRole("button", { name: "HellBot AI" }).click();
    await expect(page.getByText("HellBot AI Functionality Unavailable")).toBeVisible();

    // 5. Mobile viewport check (390x844)
    await page.setViewportSize({ width: 390, height: 844 });
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(overflow).toBe(false);
    expect(consoleErrors).toEqual([]);
  });
});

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

test.describe("Phase 3 Problem Library & Online Judge E2E", () => {
  test("catalog filters, hidden case protection, editorial lock, run/submit SSE, and bookmarks", async ({
    page,
    request,
  }) => {
    const consoleErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    // 1. Catalog displays 105 problems and filters cleanly
    await page.goto("/problems");
    await expect(
      page.getByRole("heading", { name: "Algorithmic Arena" }),
    ).toBeVisible();
    await expect(page.getByText("105 MATCHING PROBLEMS")).toBeVisible();

    await page.getByLabel("Filter by topic").selectOption("Mathematics");
    await expect(
      page.getByRole("link", { name: "Signal Harmonic Alignment", exact: true }),
    ).toBeVisible();

    // 2. Public API security checks (no hidden cases or referenceSolution leaked)
    const unauthEd = await request.get(
      "/api/problems/signal-harmonic-gcd/editorial",
    );
    expect(unauthEd.status()).toBe(401);

    const probApi = await request.get("/api/problems/signal-harmonic-gcd");
    expect(probApi.status()).toBe(200);
    const probJson = await probApi.json();
    expect(probJson.problem.referenceSolution).toBeUndefined();
    expect(probJson.problem.testCases).toHaveLength(2);

    // 3. Register user & navigate to problem
    const suffix = Date.now().toString(36);
    const handle = `judge_e2e_${suffix}`;
    const email = `judge_e2e_${suffix}@ctrlhell.dev`;
    createdEmails.push(email);

    await page.goto("/register");
    await page.getByLabel("Display Name").fill("Judge Runner");
    await page.getByLabel("Unique Handle").fill(handle);
    await page.getByLabel("Email Address").fill(email);
    await page.getByLabel("Password").fill("JudgeE2ePass1");
    await page.getByRole("button", { name: "Initialize Account" }).click();
    await expect(page).toHaveURL(new RegExp(`/u/${handle}$`));

    await page.goto("/problems/signal-harmonic-gcd");
    await expect(
      page.getByRole("heading", { name: "Signal Harmonic Alignment" }),
    ).toBeVisible();

    // 4. Editorial locks reference solution until solved
    await page.getByRole("button", { name: "Editorial" }).click();
    await expect(page.getByText("Reference solution is locked.")).toBeVisible();
    await page.getByRole("button", { name: "Description" }).click();

    // 5. Switch to Python and run starter code (should fail sample with WRONG_ANSWER or empty)
    await page.getByLabel("Solution Language").selectOption("PYTHON");
    await page.getByRole("button", { name: "Run" }).click();
    await expect(page.getByText("Sample / Custom Run")).toBeVisible();
    await expect(page.getByText("WRONG_ANSWER").first()).toBeVisible({
      timeout: 25_000,
    });

    // 6. Write valid Python solution into Monaco via clipboard/keyboard or API? Set via Monaco editor model!
    await page.evaluate(() => {
      const w = window as unknown as {
        monaco?: {
          editor: {
            getModels: () => Array<{ setValue: (v: string) => void }>;
          };
        };
      };
      const models = w.monaco?.editor.getModels() ?? [];
      if (models.length > 0) {
        models[models.length - 1].setValue(
          `import math\na, b = map(int, input().split())\ng = math.gcd(a, b)\nprint(g, (a // g) * b)\n`,
        );
      }
    });

    await page.getByRole("button", { name: "Submit" }).click();
    await expect(page.getByText("Official Judge Verdict")).toBeVisible();
    await expect(page.getByText("6/6 passed")).toBeVisible({ timeout: 25_000 });
    await expect(page.getByText("ACCEPTED").first()).toBeVisible();
    await expect(page.getByText("SOLVED", { exact: true })).toBeVisible();

    // 7. Reference solution now unlocks in Editorial tab
    await page.getByRole("button", { name: "Editorial" }).click();
    await expect(page.getByText("Reference Solution")).toBeVisible();
    await expect(page.getByText("std::gcd")).toBeVisible();

    // 8. Bookmark persists across reload
    await page.getByRole("button", { name: "Toggle bookmark" }).click();
    await expect(page.getByText("Saved", { exact: true })).toBeVisible();
    await page.reload();
    await expect(page.getByText("Saved", { exact: true })).toBeVisible();

    // 9. Mobile viewport check (390x844)
    await page.setViewportSize({ width: 390, height: 844 });
    for (const route of ["/problems", "/problems/signal-harmonic-gcd"]) {
      await page.goto(route);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(overflow, `Overflow detected on ${route}`).toBe(false);
    }

    expect(consoleErrors).toEqual([]);
  });
});

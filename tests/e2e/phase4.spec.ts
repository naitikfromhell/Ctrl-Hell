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

test.describe("Phase 4 Dashboard, Roadmaps, Leaderboard, Profile Analytics & Focus/Interview Modes", () => {
  test("verifies dashboard, roadmaps auto-progress, leaderboard, profile heatmap, and focus/interview modes", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    // 1. Register user
    const suffix = Date.now().toString(36);
    const handle = `p4_e2e_${suffix}`;
    const email = `p4_e2e_${suffix}@ctrlhell.dev`;
    createdEmails.push(email);

    await page.goto("/register");
    await page.getByLabel("Display Name").fill("Phase4 Runner");
    await page.getByLabel("Unique Handle").fill(handle);
    await page.getByLabel("Email Address").fill(email);
    await page.getByLabel("Password").fill("Phase4E2ePass1");
    await page.getByRole("button", { name: "Initialize Account" }).click();
    await expect(page).toHaveURL(new RegExp(`/u/${handle}$`));

    // 2. Verify Focus Mode and Interview Simulation Mode on /problems/signal-harmonic-gcd, then solve it
    await page.goto("/problems/signal-harmonic-gcd");
    await page.getByRole("button", { name: "Toggle Focus Mode" }).click();
    await expect(page.getByText("Exit Focus")).toBeVisible();
    await page.getByRole("button", { name: "Toggle Focus Mode" }).click();

    await page.getByRole("button", { name: "Toggle Interview Simulation" }).click();
    await expect(page.getByRole("button", { name: "Editorial" })).toHaveCount(0);
    await page.getByRole("button", { name: "Toggle Interview Simulation" }).click();
    await expect(page.getByRole("button", { name: "Editorial" })).toBeVisible();

    // Submit accepted Python solution once Monaco model is mounted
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
        monaco?: {
          editor: {
            getModels: () => Array<{ getValue: () => string }>;
          };
        };
      };
      const models = w.monaco?.editor.getModels() ?? [];
      return models.some((m) => m.getValue().includes("def solve()"));
    });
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
    await expect(page.getByText("6/6 passed")).toBeVisible({ timeout: 25_000 });

    // 3. Verify Dashboard shows real stats, Daily Challenge, Weekly Missions & Study Roadmaps
    await page.goto("/dashboard");
    await expect(page.getByText("COMMAND CENTER")).toBeVisible();
    await expect(page.getByText("Daily Challenge")).toBeVisible();
    await expect(page.getByText("Weekly Missions")).toBeVisible();
    await expect(page.getByText("Weakest DSA Topics")).toBeVisible();
    await expect(page.getByText("Signal Harmonic Alignment").first()).toBeVisible();

    // 4. Verify Study Roadmaps (all 8) + automatic solve reflection in 30 Days of Coding
    await page.goto("/roadmaps");
    await expect(page.getByText("8 ROADMAPS")).toBeVisible();
    await expect(page.getByText("Complete DSA Roadmap")).toBeVisible();
    await expect(page.getByText("30 Days of Coding")).toBeVisible();

    await page.goto("/roadmaps/30-days-of-coding");
    await expect(page.getByText("SOLVED", { exact: true }).first()).toBeVisible();
    await page.getByRole("button", { name: "Enroll in Track" }).click();
    await expect(page.getByText("ENROLLED", { exact: true })).toBeVisible();

    // 5. Verify Leaderboard shows real user entry
    await page.goto("/leaderboard");
    await expect(page.getByRole("heading", { name: "Global Leaderboard" })).toBeVisible();
    await expect(
      page.getByRole("table").getByRole("link", { name: `@${handle}` }),
    ).toBeVisible();

    // 6. Verify Enhanced Profile Analytics & Heatmap
    await page.goto(`/u/${handle}`);
    await expect(page.getByText("Submission Activity Heatmap")).toBeVisible();
    await expect(page.getByText("Language Statistics")).toBeVisible();
    await expect(page.getByText("First Blood")).toBeVisible();

    // 7. Mobile viewport check (390x844)
    await page.setViewportSize({ width: 390, height: 844 });
    for (const route of ["/dashboard", "/roadmaps", "/leaderboard"]) {
      await page.goto(route);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(overflow, `Overflow detected on ${route}`).toBe(false);
    }

    expect(consoleErrors).toEqual([]);
  });
});

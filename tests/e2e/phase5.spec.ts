import { test, expect } from "@playwright/test";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const createdEmails: string[] = [];
const createdPlaylistIds: string[] = [];
const createdAnnouncementTitles: string[] = [];

test.afterAll(async () => {
  if (createdAnnouncementTitles.length > 0) {
    await prisma.announcement.deleteMany({
      where: { title: { in: createdAnnouncementTitles } },
    });
  }
  if (createdPlaylistIds.length > 0) {
    await prisma.problemPlaylist.deleteMany({
      where: { id: { in: createdPlaylistIds } },
    });
  }
  if (createdEmails.length > 0) {
    await prisma.user.deleteMany({
      where: { email: { in: createdEmails } },
    });
  }
  await prisma.$disconnect();
});

test.describe("Phase 5 Contests, Community, Global Search, Playlists & RBAC Admin", () => {
  test("verifies contests, live contest submission, discussions, notes, playlists, global search, and RBAC admin panel", async ({
    page,
    request,
    browser,
  }) => {
    const consoleErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    // 1. Register a fresh non-admin participant
    const uniq = Date.now().toString(36);
    const email = `p5-e2e-${uniq}@ctrlhell.dev`;
    const handle = `p5_e2e_${uniq}`;
    const password = "Phase5Strong!Password";
    createdEmails.push(email);

    await page.goto("/register");
    await page.getByLabel("Display Name").fill("Phase Five Coder");
    await page.getByLabel("Unique Handle").fill(handle);
    await page.getByLabel("Email Address").fill(email);
    await page.getByLabel("Password").fill(password);
    await page.getByRole("button", { name: "Initialize Account" }).click();
    await page.waitForURL(new RegExp(`/u/${handle}`), { timeout: 15_000 });

    // 2. Non-admin RBAC enforcement on /admin & /api/admin/health
    await page.goto("/admin");
    await expect(page).not.toHaveURL(/\/admin/);
    const nonAdminHealth = await page.request.get("/api/admin/health");
    expect(nonAdminHealth.status()).toBe(403);

    // 3. Upcoming contest hides locked problem statements
    await page.goto("/contests/ctrl-hell-inferno-open");
    await expect(page.getByText(/problems are sealed until/i)).toBeVisible();

    // 4. Register in live contest & submit accepted solution in Contest Mode
    await page.goto("/contests/ctrl-hell-weekly-blitz-1");
    await expect(
      page.getByRole("heading", { name: "Ctrl+Hell Weekly Blitz #1" }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Register for Contest" }).click();
    await expect(page.getByText(/Registered · Score/)).toBeVisible();

    await page.getByRole("link", { name: "Solve in Contest" }).first().click();
    await expect(page).toHaveURL(/\/problems\/signal-harmonic-gcd\?contest=ctrl-hell-weekly-blitz-1/);
    await expect(page.getByText("CONTEST MODE")).toBeVisible();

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
          `import math\na, b = map(int, input().split())\ng = math.gcd(a, b)\nprint(g, (a // g) * b)\n`,
        );
      }
    });
    await page.getByRole("button", { name: "Submit" }).click();
    await expect(page.getByText("6/6 passed")).toBeVisible({ timeout: 25_000 });

    // Confirm user appears with 100 pts on Live Contest Leaderboard
    await page.goto("/contests/ctrl-hell-weekly-blitz-1");
    await page.getByRole("button", { name: /Live Leaderboard/ }).click();
    await expect(
      page.getByRole("table").getByRole("link", { name: `@${handle}` }),
    ).toBeVisible();
    await expect(page.getByRole("cell", { name: "100" }).first()).toBeVisible();

    // 5. Verify Discussions + Personal Notes on problem workspace
    await page.goto("/problems/signal-harmonic-gcd");
    await page.getByRole("button", { name: "Discussions" }).click();
    await page
      .getByPlaceholder("Share complexity insights, edge cases, or ask a question...")
      .fill(`Euclidean GCD runs in O(log(min(a,b))) — ${uniq}`);
    await page.getByRole("button", { name: "Publish" }).click();
    await expect(page.getByText(`Euclidean GCD runs in O(log(min(a,b))) — ${uniq}`)).toBeVisible();

    await page.getByRole("button", { name: "Notes" }).click();
    await page
      .getByPlaceholder("Note title (e.g. Invariant & edge case reminder)")
      .fill(`Overflow Note ${uniq}`);
    await page
      .getByPlaceholder("Write private algorithm notes...")
      .fill("Divide before multiplying to prevent intermediate overflow.");
    await page.getByRole("button", { name: "Save Note" }).click();
    await expect(page.getByText(`Overflow Note ${uniq}`)).toBeVisible();

    // 6. Verify Playlists creation
    await page.goto("/playlists");
    await page.getByPlaceholder("e.g. Blind 75 Graph Sprint").fill(`P5 Playlist ${uniq}`);
    await page.getByRole("button", { name: "Create Playlist" }).click();
    await page.waitForURL(/\/playlists\/.+/, { timeout: 10_000 });
    const playlistUrl = page.url();
    const plId = playlistUrl.split("/").pop();
    if (plId) createdPlaylistIds.push(plId);
    await expect(page.getByRole("heading", { name: `P5 Playlist ${uniq}` })).toBeVisible();

    // 7. Verify Global Search modal + Notification Bell
    await page.getByRole("button", { name: "Open global search" }).click();
    await page
      .getByPlaceholder("Search problems, topics, contests, roadmaps, @users...")
      .fill("Harmonic");
    await expect(
      page.getByRole("dialog").getByRole("link", { name: /Signal Harmonic Alignment/ }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Close search" }).click();

    await page.getByRole("button", { name: "Notifications" }).click();
    await expect(page.getByText(/Notifications \(/)).toBeVisible();
    await page.getByRole("button", { name: "Notifications" }).click();

    // 8. Admin Panel verification in clean isolated admin context
    const adminCtx = await browser.newContext();
    const adminPage = await adminCtx.newPage();
    await adminPage.goto("/login?callbackUrl=%2Fadmin");
    await adminPage.getByLabel("Email or Username").fill(process.env.SEED_ADMIN_EMAIL || "admin@ctrlhell.dev");
    await adminPage.getByLabel("Password").fill(process.env.SEED_ADMIN_PASSWORD ?? "");
    await adminPage.getByRole("button", { name: "Authenticate" }).click();
    await adminPage.waitForURL(/\/admin/, { timeout: 15_000 });
    await expect(
      adminPage.getByRole("heading", { name: "Platform Command & Moderation" }),
    ).toBeVisible();
    await expect(adminPage.getByText("Judge Active")).toBeVisible();

    const annTitle = `E2E Maintenance Notice ${uniq}`;
    createdAnnouncementTitles.push(annTitle);
    await adminPage.getByRole("button", { name: "Announcements" }).click();
    await adminPage.getByPlaceholder("Announcement title").fill(annTitle);
    await adminPage
      .getByPlaceholder("Announcement message")
      .fill("Automated admin panel E2E verification check.");
    await adminPage.getByRole("button", { name: "Post" }).click();
    await expect(adminPage.getByText(annTitle)).toBeVisible();
    await adminCtx.close();

    // 9. Mobile viewport check (390x844)
    await page.setViewportSize({ width: 390, height: 844 });
    for (const route of ["/contests", "/playlists", "/problems/custom"]) {
      await page.goto(route);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(overflow, `Overflow detected on ${route}`).toBe(false);
    }

    // Confirm health check endpoint remains reachable
    const health = await request.get("/api/health");
    expect(health.status()).toBe(200);
    expect(consoleErrors).toEqual([]);
  });
});

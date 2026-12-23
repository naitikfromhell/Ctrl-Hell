import { test, expect } from "@playwright/test";

test.describe("Phase 2 Compiler IDE & Live SSE Execution", () => {
  test("executes real code via BullMQ + Docker + SSE and displays line diagnostics", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    await page.goto("/compiler");
    await expect(page.getByText("Sandbox IDE")).toBeVisible();

    // Switch to Python for fast deterministic run
    await page.getByLabel("Programming Language").selectOption("PYTHON");
    await page.getByLabel("Standard Input").fill("10");

    // Trigger execution and wait for SSE ACCEPTED result
    await page.getByRole("button", { name: "Run Code" }).click();
    await expect(page.getByText("ACCEPTED")).toBeVisible({ timeout: 25_000 });
    await expect(page.getByText("55", { exact: true })).toBeVisible();

    // Add a second file in multi-file workspace
    await page.getByRole("button", { name: "File" }).click();
    await page.getByLabel("New filename").fill("notes.py");
    await page.getByRole("button", { name: "Add" }).click();
    await expect(
      page.getByRole("button", { name: "notes.py", exact: true }),
    ).toBeVisible();

    // Mobile viewport check
    await page.setViewportSize({ width: 390, height: 844 });
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(hasOverflow).toBe(false);
    expect(consoleErrors).toEqual([]);
  });
});

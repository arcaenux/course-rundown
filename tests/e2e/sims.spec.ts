import { expect, test } from "@playwright/test";

// The simulations are client-only and load when scrolled near, so every test
// scrolls the panel into view first.

test.describe("simulations", () => {
  test("the p–n junction responds to bias", async ({ page }) => {
    await page.goto("/courses/electronics/pn-junction/junction-formation");
    const sim = page.getByRole("group", { name: /look inside the junction/i });
    await sim.scrollIntoViewIfNeeded();
    await expect(sim.getByText("Depletion width")).toBeVisible({ timeout: 15000 });

    await sim.getByRole("button", { name: "Pause motion" }).click();
    await expect(sim.getByRole("button", { name: "Play motion" })).toBeVisible();

    const bias = sim.getByRole("slider", { name: "Applied voltage (positive = forward)" });
    await bias.focus();
    await bias.press("End");
    await expect(sim.getByText(/Strong forward bias/i)).toBeVisible();
  });

  test("the doping lattice switches material type and heats up", async ({ page }) => {
    await page.goto("/courses/electronics/semiconductor-fundamentals/doping");
    const sim = page.getByRole("group", { name: /dope the silicon/i });
    await sim.scrollIntoViewIfNeeded();

    await sim.getByRole("button", { name: "p-type (acceptors)" }).click();
    await expect(sim.getByText(/p-type silicon with/i)).toBeVisible();

    const temperature = sim.getByRole("slider", { name: "Temperature" });
    await temperature.focus();
    await temperature.press("End");
    await expect(sim.getByText(/thermal carriers now rival/i)).toBeVisible();
  });

  test("the CLT sampler collects sample means", async ({ page }) => {
    await page.goto("/courses/statistics/probability/normal-distribution");
    const sim = page.getByRole("group", { name: /the Central Limit Theorem/i });
    await sim.scrollIntoViewIfNeeded();

    await sim.getByRole("button", { name: "Draw 1" }).click();
    await sim.getByRole("button", { name: "Draw 1" }).click();
    await sim.getByRole("button", { name: "Draw 1" }).click();
    await expect(sim.locator('p[role="status"]')).toContainText("3 sample means");
  });

  test("no simulation page scrolls sideways at 360 px", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    for (const path of [
      "/courses/electronics/pn-junction/junction-formation",
      "/courses/electronics/semiconductor-fundamentals/doping",
      "/courses/statistics/probability/normal-distribution",
    ]) {
      await page.goto(path);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, path).toBeLessThanOrEqual(1);
    }
  });
});

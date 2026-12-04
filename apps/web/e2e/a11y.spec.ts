import { expect, test } from "@playwright/test";
import { expectNoAxeViolations, waitForRanking } from "./helpers";

for (const scheme of ["light", "dark"] as const) {
  test.describe(`axe, ${scheme}`, () => {
    test.use({ colorScheme: scheme });

    test("startsidan", async ({ page }) => {
      await page.goto("/?v=8");
      await waitForRanking(page);
      await expectNoAxeViolations(page);
    });

    test("ortsidan med jämförelse", async ({ page }) => {
      await page.goto("/skidort/st-anton?v=8&jamfor=verbier");
      await expect(page.getByRole("figure")).toBeVisible();
      await expectNoAxeViolations(page);
    });

    test("om-sidan och 404", async ({ page }) => {
      await page.goto("/om");
      await expectNoAxeViolations(page);
      const response = await page.goto("/finns-inte");
      expect(response?.status()).toBe(404);
      await expect(
        page.getByRole("heading", { level: 1, name: "Sidan finns inte" }),
      ).toBeVisible();
      await expectNoAxeViolations(page);
    });
  });
}

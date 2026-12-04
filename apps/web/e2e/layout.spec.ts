import { expect, test } from "@playwright/test";
import { waitForRanking } from "./helpers";

test.describe("360 px", () => {
  test.use({ viewport: { width: 360, height: 780 } });

  for (const url of [
    "/?v=51-2&land=AT",
    "/skidort/st-anton?v=8&jamfor=zermatt&ar=20",
    "/om",
    "/finns-inte",
  ]) {
    test(`ingen horisontell scroll på ${url}`, async ({ page }) => {
      await page.goto(url);
      if (url.startsWith("/?")) await waitForRanking(page);
      await expect(page.locator("main")).toBeVisible();
      // Tabellen är hopfälld: öppna den, så att den smala tabellen med jämförelse mäts.
      if (url.startsWith("/skidort/")) {
        await page.getByText("Alla veckor i siffror", { exact: true }).click();
        await expect(page.getByRole("table")).toBeVisible();
      }
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
    });
  }
});

test("inga anrop till andra domäner", async ({ page, baseURL }) => {
  const origin = new URL(baseURL!).origin;
  const external: string[] = [];
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (url.protocol.startsWith("http") && url.origin !== origin)
      external.push(request.url());
  });
  await page.goto("/?v=8");
  await waitForRanking(page);
  await page.goto("/skidort/are?jamfor=st-anton");
  await expect(page.getByRole("figure")).toBeVisible();
  await page.goto("/om");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  expect(external).toEqual([]);
});

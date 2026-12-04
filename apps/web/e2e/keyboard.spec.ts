import { expect, test } from "@playwright/test";
import { waitForRanking } from "./helpers";

test("startsidan och ortsidan går att använda med tangentbord", async ({
  page,
}) => {
  await page.goto("/?v=8");
  await waitForRanking(page);

  // Från sidhuvudet genom filtren till första orten i listan.
  const firstResort = page
    .getByRole("list", { name: /Säkrast puder/ })
    .getByRole("link")
    .first();
  const name = await firstResort.textContent();
  let reached = false;
  for (let i = 0; i < 40 && !reached; i++) {
    await page.keyboard.press("Tab");
    reached = await firstResort.evaluate((el) => el === document.activeElement);
  }
  expect(reached).toBe(true);

  // Stjärnan efter länken.
  await page.keyboard.press("Tab");
  await expect(page.locator(":focus")).toHaveAttribute("aria-pressed", "false");
  await page.keyboard.press("Enter");
  await expect(page.locator(":focus")).toHaveAttribute("aria-pressed", "true");

  // Tillbaka till länken och in på ortsidan.
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Enter");
  await expect(
    page.getByRole("heading", { level: 1, name: name! }),
  ).toBeVisible();
  await expect(page).toHaveURL(/\/skidort\/.+\?v=8$/);

  // Diagrammet: tabba tills gruppen har fokus, byt vecka med pilar.
  const chart = page.getByRole("group", {
    name: /Byt vecka med vänster- och högerpil/,
  });
  let onChart = false;
  for (let i = 0; i < 60 && !onChart; i++) {
    await page.keyboard.press("Tab");
    onChart = await chart.evaluate((el) => el === document.activeElement);
  }
  expect(onChart).toBe(true);
  const live = page.getByTestId("chart-live");
  await expect(live).toContainText("v.8");
  await page.keyboard.press("ArrowRight");
  await expect(live).toContainText("v.9");

  // Fokus syns.
  const outline = await chart.evaluate(
    (el) => getComputedStyle(el).outlineStyle,
  );
  expect(outline).not.toBe("none");
});

test("länken i ingressen flyttar fokus till rankingens rubrik", async ({
  page,
}) => {
  await page.goto("/?v=8");
  await waitForRanking(page);
  const link = page.getByRole("link", { name: "Se säkraste orterna" });
  // Sidhuvudets tre länkar kommer före länken i ingressen.
  for (let i = 0; i < 4; i++) await page.keyboard.press("Tab");
  await expect(link).toBeFocused();
  await page.keyboard.press("Enter");
  const heading = page.getByRole("heading", {
    level: 2,
    name: /Säkrast puder/,
  });
  await expect(heading).toBeFocused();
  await expect(heading).toBeInViewport();
  // Nästa Tab går in i filtren under rubriken och svarsraden, sedan till teckenförklaringens länk.
  await page.keyboard.press("Tab");
  await expect(page.getByLabel("Från")).toBeFocused();
  for (let i = 0; i < 20; i++) {
    const onKey = await page
      .getByRole("link", { name: "Så läser du siffrorna" })
      .evaluate((el) => el === document.activeElement);
    if (onKey) break;
    await page.keyboard.press("Tab");
  }
  await expect(
    page.getByRole("link", { name: "Så läser du siffrorna" }),
  ).toBeFocused();
});

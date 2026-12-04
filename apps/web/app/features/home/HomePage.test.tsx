import type { ResortWeeklyFile } from "@pudersakert/core";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createRoutesStub, useLocation } from "react-router";
import { beforeEach, describe, expect, it } from "vitest";
import { FAVORITES_KEY } from "../../lib/favorites";
import { fixtureFile, hitsIn } from "../../test-utils/fixtures";
import { HomePage } from "./HomePage";

const files = new Map<string, ResortWeeklyFile>(
  [
    fixtureFile("st-anton", { powder: hitsIn(9, 9), totalCm: () => 60 }),
    fixtureFile("ischgl", { powder: hitsIn(9, 5), totalCm: () => 50 }),
    fixtureFile("kitzbuehel", { powder: hitsIn(9, 5), totalCm: () => 30 }),
    fixtureFile("are", { powder: hitsIn(9, 10), totalCm: () => 40 }),
    fixtureFile("chamonix", { powder: hitsIn(8, 10), totalCm: () => 80 }),
  ].map((f) => [f.resortId, f]),
);

function Location() {
  return <output data-testid="location">{useLocation().search}</output>;
}

function renderAt(url: string) {
  const Stub = createRoutesStub([
    {
      path: "/",
      Component: () => (
        <>
          <HomePage files={files} today="2026-07-01" />
          <Location />
        </>
      ),
    },
  ]);
  return render(<Stub initialEntries={[url]} />);
}

async function rankedNames() {
  const list = await screen.findByRole("list", { name: /Säkrast puder/ });
  return within(list)
    .getAllByRole("link")
    .map((link) => link.textContent);
}

beforeEach(() => localStorage.clear());

describe("startsidan", () => {
  it("visar bara österrikiska orter i rätt ordning för ?v=9&land=AT", async () => {
    renderAt("/?v=9&land=AT");
    expect(await rankedNames()).toEqual([
      "St. Anton am Arlberg",
      "Ischgl",
      "Kitzbühel",
    ]);
    const first = screen.getAllByRole("listitem")[0]!;
    expect(first).toHaveTextContent("Puder 9 av 10 vintrar");
    expect(first).toHaveTextContent("Normalt 60 cm nysnö under v.9");
    expect(screen.getByRole("radio", { name: "Österrike" })).toBeChecked();
    expect(screen.getByLabelText("Från")).toHaveValue("9");
  });

  it("återskapar samma vy från samma URL", async () => {
    const first = renderAt("/?v=9&land=AT&ar=5");
    const before = await rankedNames();
    first.unmount();
    renderAt("/?v=9&land=AT&ar=5");
    expect(await rankedNames()).toEqual(before);
  });

  it("länkar till ortsidan med veckan", async () => {
    renderAt("/?v=8-9");
    const list = await screen.findByRole("list", {
      name: /Säkrast puder v\.8–9/,
    });
    expect(
      within(list).getByRole("link", { name: "Chamonix" }),
    ).toHaveAttribute("href", "/skidort/chamonix?v=8-9");
  });

  it("skriver valen till URL:en", async () => {
    const user = userEvent.setup();
    renderAt("/?v=9");
    await user.click(await screen.findByRole("radio", { name: "Sverige" }));
    expect(await rankedNames()).toEqual(["Åre"]);
    await user.selectOptions(screen.getByLabelText("Till"), "11");
    expect(screen.getByTestId("location")).toHaveTextContent("?v=9-11&land=SE");
  });

  it("länken i ingressen leder till rankingen och förklaringen står vid rubriken", async () => {
    renderAt("/?v=8");
    await rankedNames();
    const link = screen.getByRole("link", { name: "Se säkraste orterna" });
    const target = link.getAttribute("href")!.slice(1);
    expect(document.getElementById(target)).toContainElement(
      screen.getByRole("heading", { level: 2, name: /Säkrast puder/ }),
    );
    expect(
      screen.getByText(
        /Hur många av de senaste 10 vintrarna gav minst en puderdag under v\.8\?/,
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/En ruta per vinter, äldst till vänster/),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Så läser du siffrorna" }),
    ).toHaveAttribute("href", "/om#sa-laser-du-siffrorna");
  });

  it("ritar rutorna vinter för vinter med vinterns namn", async () => {
    renderAt("/?v=9&land=AT");
    const list = await screen.findByRole("list", { name: /Säkrast puder/ });
    const segments = list
      .querySelector(".ranked-row")!
      .querySelectorAll(".season-bar__segment");
    expect(segments).toHaveLength(10);
    // St. Anton: puder de 9 äldsta vintrarna, inte den senaste (2024/25).
    expect(segments[0]).toHaveAttribute("title", "2015/16: puder");
    expect(segments[9]).toHaveAttribute("title", "2024/25: inget puder");
  });

  it("använder förvald vecka när URL:en saknar vecka", async () => {
    renderAt("/");
    expect(await screen.findByLabelText("Från")).toHaveValue("8");
  });

  it("flyttar Till när Från väljs efter den", async () => {
    const user = userEvent.setup();
    renderAt("/?v=8-9");
    await user.selectOptions(await screen.findByLabelText("Från"), "12");
    expect(screen.getByLabelText("Till")).toHaveValue("12");
  });
});

describe("favoriter", () => {
  it("stjärnan sparar en ort som favorit", async () => {
    const user = userEvent.setup();
    renderAt("/?v=9");
    const star = await screen.findByRole("button", {
      name: "Spara Ischgl som favorit",
    });
    expect(star).toHaveAttribute("aria-pressed", "false");
    await user.click(star);
    expect(
      screen.getByRole("button", { name: "Ta bort Ischgl från favoriter" }),
    ).toHaveAttribute("aria-pressed", "true");
    expect(JSON.parse(localStorage.getItem(FAVORITES_KEY)!)).toEqual([
      "ischgl",
    ]);
  });

  it("visar bara favoriter med fav=1", async () => {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(["chamonix", "are"]));
    renderAt("/?v=9&fav=1");
    expect(await rankedNames()).toEqual(["Åre", "Chamonix"]);
    expect(
      screen.getByRole("checkbox", { name: "Bara mina favoriter" }),
    ).toBeChecked();
  });

  it("visar tomt läge med uppmaning när det inte finns några favoriter", async () => {
    const user = userEvent.setup();
    renderAt("/?v=9");
    await user.click(
      await screen.findByRole("checkbox", { name: "Bara mina favoriter" }),
    );
    expect(
      screen.getByRole("heading", { name: "Inga orter matchar" }),
    ).toHaveFocus();
    expect(screen.getByText(/Tryck på stjärnan/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Visa alla orter" }));
    expect(await rankedNames()).toHaveLength(5);
  });

  it("säger till när ingen favorit finns i valt land", async () => {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(["are"]));
    renderAt("/?v=9&fav=1&land=AT");
    expect(
      await screen.findByText("Ingen av dina favoriter ligger i Österrike."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Inga orter matchar" }),
    ).not.toHaveFocus();
  });
});

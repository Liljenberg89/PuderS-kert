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
          <HomePage files={files} today="2026-07-01" season={2026} />
          <Location />
        </>
      ),
    },
  ]);
  return render(<Stub initialEntries={[url]} />);
}

/** Alla orter i ordning, också de hopfällda under "nästan aldrig". */
async function rankedNames() {
  const list = await screen.findByRole("list", { name: /Säkrast puder/ });
  const rare = screen.queryByRole("list", { name: /nästan aldrig/ });
  return [list, ...(rare ? [rare] : [])].flatMap((l) =>
    within(l)
      .getAllByRole("link")
      .map((link) => link.textContent),
  );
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
    const list = screen.getByRole("list", { name: /Säkrast puder/ });
    const first = within(list).getAllByRole("listitem")[0]!;
    expect(first).toHaveTextContent(
      "Mycket goda chanser Puder 9 av 10 vintrar",
    );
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
        /Chansen bygger på hur många av de senaste 20 vintrarna som gav minst en puderdag under v\.8/,
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/En ruta per vinter, fylld om den gav puder/),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Så läser du siffrorna" }),
    ).toHaveAttribute("href", "/om#sa-laser-du-siffrorna");
  });

  it("räknar på de senaste 20 vintrarna när URL:en saknar period", async () => {
    renderAt("/?v=8");
    await rankedNames();
    expect(screen.getByRole("radio", { name: "20" })).toBeChecked();
    expect(
      screen.getByText(/de senaste 20 vintrarna som gav minst en puderdag/),
    ).toBeInTheDocument();
  });

  it("fyller rutorna från vänster i listan", async () => {
    renderAt("/?v=9&land=AT");
    const list = await screen.findByRole("list", { name: /Säkrast puder/ });
    const segments = [
      ...list
        .querySelector(".ranked-row")!
        .querySelectorAll(".season-bar__segment"),
    ];
    expect(segments).toHaveLength(10);
    // St. Anton: 9 av 10 vintrar, de nio fyllda rutorna först.
    expect(
      segments.map((s) => s.classList.contains("season-bar__segment--hit")),
    ).toEqual([...Array<boolean>(9).fill(true), false]);
  });

  it("skriver chansnivån i ord i varje rad och i teckenförklaringen", async () => {
    renderAt("/?v=9&land=AT");
    const list = await screen.findByRole("list", { name: /Säkrast puder/ });
    const rows = within(list).getAllByRole("listitem");
    expect(rows[1]).toHaveTextContent(
      "Mycket goda chanser Puder 5 av 10 vintrar",
    );
    const key = screen.getByRole("list", { name: "Chansnivåer" });
    expect(key).toHaveTextContent("Mycket goda chanser 45 % eller mer");
    expect(key).toHaveTextContent("Goda chanser 30–44 %");
    expect(key).toHaveTextContent("Små chanser 10–29 %");
    expect(key).toHaveTextContent("Nästan aldrig under 10 %");
  });

  it("svarar med orterna på bästa nivån, högst tre vid namn", async () => {
    renderAt("/?v=9");
    await rankedNames();
    expect(
      screen.getByText((_, el) =>
        el?.classList.contains("ranking-answer")
          ? el.textContent ===
            "Bäst chans v.9: Åre, St. Anton am Arlberg, Ischgl och 1 till Mycket goda chanser"
          : false,
      ),
    ).toBeInTheDocument();
  });

  it("svarar att veckan sällan ger puder när ingen ort når små chanser", async () => {
    renderAt("/?v=12");
    expect(
      await screen.findByText(
        "v.12 har sällan gett puder på någon av orterna.",
      ),
    ).toBeInTheDocument();
    // Ingen ort ovanför: inget fälls ihop.
    expect(await rankedNames()).toHaveLength(5);
    expect(screen.queryByText(/^Visa/)).not.toBeInTheDocument();
  });

  it("fäller ihop orterna där veckan nästan aldrig gett puder och fortsätter numreringen", async () => {
    const user = userEvent.setup();
    renderAt("/?v=9");
    const summary = await screen.findByText(
      "Visa 1 ort där v.9 nästan aldrig gett puder",
    );
    const details = summary.closest("details")!;
    expect(details).not.toHaveAttribute("open");
    const rare = within(details).getByRole("list", {
      name: "Orter där v.9 nästan aldrig gett puder",
    });
    expect(rare).toHaveAttribute("start", "5");
    expect(within(rare).getByRole("link")).toHaveTextContent("Chamonix");
    expect(rare.querySelector(".ranked-row__rank")).toHaveTextContent("5");
    await user.click(summary);
    expect(details).toHaveAttribute("open");
  });

  it("anpassar texten för ett intervall", async () => {
    renderAt("/?v=9-10");
    expect(
      await screen.findByText(
        "Visa 1 ort där v.9–10 nästan aldrig gett puder någon av veckorna",
      ),
    ).toBeInTheDocument();
  });

  it("visar datum i veckovalet och i rubriken", async () => {
    renderAt("/?v=8");
    const from = await screen.findByLabelText("Från");
    expect(
      within(from).getByRole("option", { name: "v.8 · 22–28 feb" }),
    ).toHaveValue("8");
    expect(
      within(from).getByRole("option", { name: "v.1 · 4–10 jan" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        level: 2,
        name: "Säkrast puder v.8 (22–28 feb)",
      }),
    ).toBeInTheDocument();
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

describe("filterknappen (mobil)", () => {
  it("är stängd från början och styr filtren med aria-expanded", async () => {
    const user = userEvent.setup();
    renderAt("/?v=8");
    const toggle = await screen.findByRole("button", {
      name: /Ändra vecka, land och period/,
    });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    const panel = document.getElementById(
      toggle.getAttribute("aria-controls")!,
    );
    expect(panel).toContainElement(screen.getByLabelText("Från"));
    expect(panel).toContainElement(
      screen.getByRole("radio", { name: "Sverige" }),
    );
    expect(panel?.closest("[data-open]")).toBeNull();
    await user.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(panel?.closest("[data-open]")).not.toBeNull();
    await user.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "false");
  });

  it("sammanfattar urvalet i knappen", async () => {
    renderAt("/?v=8");
    expect(
      await screen.findByRole("button", {
        name: "Ändra vecka, land och period v.8 · Alla länder · 20 vintrar",
      }),
    ).toBeInTheDocument();
  });

  it("uppdaterar sammanfattningen när valen ändras", async () => {
    const user = userEvent.setup();
    renderAt("/?v=9-10&land=AT&ar=5");
    const toggle = await screen.findByRole("button", {
      name: /Ändra vecka, land och period/,
    });
    expect(toggle).toHaveTextContent("v.9–10 · Österrike · 5 vintrar");
    await user.click(toggle);
    await user.click(screen.getByRole("radio", { name: "Alla" }));
    await user.click(
      screen.getByRole("checkbox", { name: "Bara mina favoriter" }),
    );
    expect(toggle).toHaveTextContent(
      "v.9–10 · Alla länder · 5 vintrar · Bara favoriter",
    );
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

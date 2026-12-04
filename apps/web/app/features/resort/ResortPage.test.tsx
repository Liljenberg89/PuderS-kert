import {
  getResort,
  type ResortWeeklyFile,
  type SeasonWeek,
} from "@pudersakert/core";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createRoutesStub, useLocation } from "react-router";
import { beforeEach, describe, expect, it } from "vitest";
import { fixtureFile } from "../../test-utils/fixtures";
import ResortRoute from "../../routes/resort";
import { ResortPage } from "./ResortPage";

const stAnton = getResort("st-anton")!;

// v.6 puder alla 10 vintrar, v.8 och v.3 9 av 10 vintrar (v.8 har mer nysnö ett normalt år).
const powder = (w: SeasonWeek, s: number) =>
  w === 6 || ((w === 8 || w === 3) && s < 9) ? 1 : 0;
const totalCm = (w: SeasonWeek) =>
  ({ 6: 71, 8: 58, 3: 52 })[w as 6 | 8 | 3] ?? 10;
const files = new Map<string, ResortWeeklyFile>([
  ["st-anton", fixtureFile("st-anton", { powder, totalCm })],
]);

function Location() {
  return <output data-testid="location">{useLocation().search}</output>;
}

function renderAt(url: string, data = files) {
  const Stub = createRoutesStub([
    {
      path: "/skidort/:id",
      Component: () => (
        <>
          <ResortPage resort={stAnton} files={data} season={2026} />
          <Location />
        </>
      ),
    },
  ]);
  return render(<Stub initialEntries={[url]} />);
}

beforeEach(() => localStorage.clear());

describe("ortsidan", () => {
  it("visar ortfakta", async () => {
    renderAt("/skidort/st-anton");
    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "St. Anton am Arlberg",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(`Österrike · ${stAnton.region}`),
    ).toBeInTheDocument();
    const facts = screen.getByText("Dalstation").closest("dl")!;
    expect(facts).toHaveTextContent(/Dalstation\s*1\s304 m/);
    expect(facts).toHaveTextContent(/Topp\s*2\s811 m/);
    expect(facts).toHaveTextContent(/Mäthöjd\s*2\s058 m/);
  });

  it("visar bästa period i en mening, med vintrarna i tidsordning", async () => {
    renderAt("/skidort/st-anton");
    const section = await screen.findByRole("region", { name: "Bästa period" });
    expect(section).toHaveTextContent(
      "Bäst chans v.3 och v.6 (slutet av januari och mitten av februari)",
    );
    expect(section).toHaveTextContent(
      "Mycket goda chanser under de veckorna, räknat på de senaste 20 vintrarna.",
    );
    const rows = within(section)
      .getAllByRole("list")[0]!
      .querySelectorAll(":scope > li");
    expect(rows).toHaveLength(2);
    expect(rows[0]).toHaveTextContent(
      "v.3 18–24 jan Mycket goda chanser puder 9 av 10 vintrar",
    );
    // Vilka vintrar som gav puder finns som text för skärmläsare och som title per ruta.
    expect(rows[0]).toHaveTextContent(/2015\/16, .*2023\/24\)/);
    expect(rows[0]).not.toHaveTextContent("2024/25");
    const segments = rows[0]!.querySelectorAll(".season-bar__segment");
    expect(segments[0]).toHaveAttribute("title", "2015/16: puder");
    expect(segments[9]).toHaveAttribute("title", "2024/25: inget puder");
    expect(rows[1]).toHaveTextContent(
      "v.6 8–14 feb Mycket goda chanser puder 10 av 10 vintrar",
    );
  });

  it("listar veckorna per chansnivå i ord under kalenderremsan", async () => {
    renderAt("/skidort/st-anton");
    const section = await screen.findByRole("region", { name: "Bästa period" });
    expect(
      within(section).getByRole("heading", {
        name: "Hela säsongen, vecka för vecka",
      }),
    ).toBeInTheDocument();
    // Remsan är dekorativ, texten bär informationen.
    expect(section.querySelector(".season-calendar__strip")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
    expect(section.querySelectorAll(".season-calendar__cell")).toHaveLength(30);
    expect(section).toHaveTextContent(
      "Mycket goda chanser (45 % eller mer): v.3, v.6, v.8",
    );
    expect(section).toHaveTextContent("Goda chanser (30–44 %): inga veckor");
    expect(section).toHaveTextContent(
      "Nästan aldrig (under 10 %): v.40–2, v.4–5, v.7, v.9–17",
    );
  });

  it("säger tydligt till när ingen vecka når små chanser", async () => {
    renderAt(
      "/skidort/st-anton",
      new Map([["st-anton", fixtureFile("st-anton")]]),
    );
    const section = await screen.findByRole("region", { name: "Bästa period" });
    expect(section).toHaveTextContent(
      "Ingen vecka sticker ut här. Varje vecka har gett puder färre än 10 % av de senaste 20 vintrarna.",
    );
    expect(section).not.toHaveTextContent("Bäst chans");
  });

  it("visar en tabell med vintrar med puder och nysnö ett normalt år per vecka", async () => {
    const user = userEvent.setup();
    renderAt("/skidort/st-anton");
    const summary = await screen.findByText("Alla veckor i siffror");
    expect(summary.closest("details")).not.toHaveAttribute("open");
    await user.click(summary);
    const table = screen.getByRole("table", {
      name: /Alla veckor i siffror, senaste 20 vintrarna/,
    });
    expect(
      within(table).getByRole("columnheader", { name: "Vintrar med puder" }),
    ).toBeInTheDocument();
    expect(
      within(table).getByRole("columnheader", { name: "Nysnö ett normalt år" }),
    ).toBeInTheDocument();
    expect(within(table).getAllByRole("row")).toHaveLength(31);
    const v8 = within(table)
      .getByRole("rowheader", { name: /^v\.8/ })
      .closest("tr")!;
    expect(v8).toHaveTextContent("9 av 10");
    expect(v8).toHaveTextContent("58 cm");
  });

  it("visar temperaturen och hur pudret brukar vara i perioden, avläsningen och tabellen", async () => {
    const user = userEvent.setup();
    // v.3 brukar vara -14 °C, övriga veckor -8 °C. Alla puderdagar är torra.
    const tempC = (w: SeasonWeek) => (w === 3 ? -14 : -8);
    const data = new Map([
      [
        "st-anton",
        fixtureFile("st-anton", {
          powder,
          totalCm,
          tempC,
          dryShare: 1,
        }),
      ],
    ]);
    renderAt("/skidort/st-anton?v=8", data);
    const section = await screen.findByRole("region", { name: "Bästa period" });
    expect(section.querySelector(".best-row--current")).toHaveTextContent(
      /puder 9 av 10 vintrar.*Normalt −8\s°C · Oftast torrt puder/,
    );
    expect(screen.getByTestId("chart-live")).toHaveTextContent(
      /Normalt 58 cm nysnö under veckan\s*Normalt −8\s°C · Oftast torrt puder/,
    );
    await user.click(screen.getByText("Alla veckor i siffror"));
    const table = screen.getByRole("table", { name: /Alla veckor i siffror/ });
    expect(
      within(table).getByRole("columnheader", {
        name: "Temperatur och puder",
      }),
    ).toBeInTheDocument();
    const row = (week: number) =>
      within(table)
        .getByRole("rowheader", { name: new RegExp(`^v\\.${week}(?!\\d)`) })
        .closest("tr")!;
    // Cellen har också den korta formen ("−8°") för den smala tabellen med jämförelse.
    expect(row(8)).toHaveTextContent(/−8\s°C.*torrt/);
    expect(row(3)).toHaveTextContent(/−14\s°C.*torrt/);
    // v.10 gav aldrig puder: bara temperaturen, inget om pudret.
    expect(row(10)).toHaveTextContent(/−8\s°C/);
    expect(row(10)).not.toHaveTextContent(/torrt|blandat|blötare/);
  });

  it("markerar veckan från ?v=8", async () => {
    renderAt("/skidort/st-anton?v=8");
    const section = await screen.findByRole("region", { name: "Bästa period" });
    const current = section.querySelector(".best-row--current")!;
    expect(current).toHaveTextContent(
      "Din vecka v.8 22–28 feb Mycket goda chanser puder 9 av 10 vintrar",
    );
    expect(
      section.querySelector(".season-calendar__week--highlight"),
    ).toHaveTextContent("▲8");
    const table = screen.getByRole("table", { name: /Alla veckor i siffror/ });
    const v8 = within(table)
      .getByRole("rowheader", { name: /^v\.8/ })
      .closest("tr")!;
    expect(v8).toHaveTextContent("Vald");
    expect(
      screen.getByRole("link", { name: /Alla orter \(v\.8\)/ }),
    ).toHaveAttribute("href", "/?v=8");
  });

  it("byter period via URL:en", async () => {
    const user = userEvent.setup();
    renderAt("/skidort/st-anton?v=8");
    await user.click(await screen.findByRole("radio", { name: "5" }));
    expect(screen.getByTestId("location")).toHaveTextContent("?v=8&ar=5");
    expect(
      screen.getByRole("table", { name: /senaste 5 vintrarna/ }),
    ).toBeInTheDocument();
    const section = screen.getByRole("region", { name: "Bästa period" });
    expect(section).toHaveTextContent("räknat på de senaste 5 vintrarna");
    const rows = within(section).getAllByRole("listitem");
    expect(rows[0]).toHaveTextContent(
      "v.3 18–24 jan Mycket goda chanser puder 4 av 5 vintrar",
    );
    expect(rows[1]).toHaveTextContent(
      "v.6 8–14 feb Mycket goda chanser puder 5 av 5 vintrar",
    );
  });

  it("räknar på de senaste 20 vintrarna som standard", async () => {
    renderAt("/skidort/st-anton");
    expect(await screen.findByRole("radio", { name: "20" })).toBeChecked();
  });

  it("har en favoritknapp med synlig text", async () => {
    const user = userEvent.setup();
    renderAt("/skidort/st-anton");
    await user.click(
      await screen.findByRole("button", { name: "Spara som favorit" }),
    );
    expect(
      screen.getByRole("button", { name: "Sparad som favorit" }),
    ).toHaveAttribute("aria-pressed", "true");
  });
});

describe("routen /skidort/:id", () => {
  it("ger 404-sidan för okänt id", async () => {
    const Stub = createRoutesStub([
      { path: "/skidort/:id", Component: ResortRoute },
    ]);
    render(<Stub initialEntries={["/skidort/finns-inte"]} />);
    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Sidan finns inte",
      }),
    ).toBeInTheDocument();
  });
});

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

function renderAt(url: string) {
  const Stub = createRoutesStub([
    {
      path: "/skidort/:id",
      Component: () => (
        <>
          <ResortPage resort={stAnton} files={files} />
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

  it("visar de tre säkraste veckorna", async () => {
    renderAt("/skidort/st-anton");
    const top = await screen.findByRole("list", { name: /Säkraste veckorna/ });
    const cards = within(top).getAllByRole("listitem");
    expect(
      cards.map((c) => within(c).getByRole("heading").textContent),
    ).toEqual(["v.6", "v.8", "v.3"]);
    expect(cards[0]).toHaveTextContent("Puder 10 av 10 vintrar");
    expect(cards[1]).toHaveTextContent("Normalt 58 cm nysnö under veckan");
    // Vilka vintrar som gav puder finns som text för skärmläsare.
    expect(cards[1]).toHaveTextContent(/2015\/16, .*2023\/24\)/);
    expect(cards[1]).not.toHaveTextContent("2024/25");
  });

  it("visar en tabell med vintrar med puder och nysnö ett normalt år per vecka", async () => {
    renderAt("/skidort/st-anton");
    const table = await screen.findByRole("table", {
      name: /Alla veckor i siffror, senaste 10 vintrarna/,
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

  it("markerar veckan från ?v=8", async () => {
    renderAt("/skidort/st-anton?v=8");
    const table = await screen.findByRole("table", {
      name: /Alla veckor i siffror/,
    });
    const v8 = within(table)
      .getByRole("rowheader", { name: /^v\.8/ })
      .closest("tr")!;
    expect(v8).toHaveTextContent("Vald");
    expect(screen.getByText("Din vecka")).toBeInTheDocument();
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
    const top = screen.getByRole("list", { name: /Säkraste veckorna/ });
    expect(within(top).getAllByRole("listitem")[0]).toHaveTextContent(
      "Puder 5 av 5 vintrar",
    );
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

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
import { ResortPage } from "./ResortPage";

const stAnton = getResort("st-anton")!;
const files = new Map<string, ResortWeeklyFile>([
  [
    "st-anton",
    fixtureFile("st-anton", {
      powder: (w: SeasonWeek, s) => (w === 8 && s < 9 ? 1 : 0),
      totalCm: () => 58,
    }),
  ],
  [
    "chamonix",
    fixtureFile("chamonix", {
      powder: (w: SeasonWeek, s) => (w === 8 && s < 7 ? 1 : 0),
      totalCm: () => 61,
    }),
  ],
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
          <ResortPage resort={stAnton} files={files} season={2026} />
          <Location />
        </>
      ),
    },
  ]);
  return render(<Stub initialEntries={[url]} />);
}

beforeEach(() => localStorage.clear());

describe("jämförelse", () => {
  it("ger två serier med ?jamfor=chamonix", async () => {
    renderAt("/skidort/st-anton?jamfor=chamonix");
    const figure = await screen.findByRole("figure", {
      name: /Vintrar med puder, vecka för vecka/,
    });
    expect(within(figure).getByText("Chamonix")).toBeInTheDocument();
    const table = screen.getByRole("table");
    expect(
      within(table).getByRole("columnheader", { name: "Chamonix" }),
    ).toBeInTheDocument();
    expect(
      within(table).getByRole("columnheader", { name: "St. Anton am Arlberg" }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Jämför med")).toHaveValue("chamonix");
  });

  it("ignorerar jämförelse med samma ort", async () => {
    renderAt("/skidort/st-anton?jamfor=st-anton");
    await screen.findByRole("figure", {
      name: /Vintrar med puder, vecka för vecka/,
    });
    expect(
      screen.queryByRole("columnheader", { name: "St. Anton am Arlberg" }),
    ).not.toBeInTheDocument();
    expect(screen.getByLabelText("Jämför med")).toHaveValue("");
    expect(
      within(screen.getByLabelText("Jämför med")).queryByRole("option", {
        name: "St. Anton am Arlberg",
      }),
    ).toBeNull();
  });

  it("skriver vald jämförelseort till URL:en", async () => {
    const user = userEvent.setup();
    renderAt("/skidort/st-anton?v=8");
    await user.selectOptions(
      await screen.findByLabelText("Jämför med"),
      "chamonix",
    );
    expect(screen.getByTestId("location")).toHaveTextContent(
      "?v=8&jamfor=chamonix",
    );
  });
});

describe("diagrammet", () => {
  it("går att använda med tangentbord", async () => {
    const user = userEvent.setup();
    renderAt("/skidort/st-anton?jamfor=chamonix");
    const chart = await screen.findByRole("group", {
      name: /Byt vecka med vänster- och högerpil/,
    });
    const live = screen.getByTestId("chart-live");
    expect(live).toBeEmptyDOMElement();
    chart.focus();
    await user.keyboard("{ArrowRight}");
    expect(live).toHaveTextContent("v.40");
    await user.keyboard("{End}");
    expect(live).toHaveTextContent("v.17");
    await user.keyboard("{Home}{ArrowRight}");
    expect(live).toHaveTextContent("v.41");
    await user.keyboard("{Escape}");
    expect(live).toBeEmptyDOMElement();
  });

  it("visar den markerade veckan med båda serierna från start", async () => {
    renderAt("/skidort/st-anton?v=8&jamfor=chamonix");
    const live = await screen.findByTestId("chart-live");
    expect(live).toHaveTextContent("v.8");
    expect(live).toHaveTextContent(
      "St. Anton am Arlberg Mycket goda chanser Puder 9 av 10 vintrar Normalt 58 cm nysnö under veckan",
    );
    expect(live).toHaveTextContent(
      "Chamonix Mycket goda chanser Puder 7 av 10 vintrar Normalt 61 cm nysnö under veckan",
    );
  });

  it("döljer SVG:n för skärmläsare och har inga fokuserbara element i den", async () => {
    const { container } = renderAt("/skidort/st-anton");
    await screen.findByRole("figure");
    const svg = container.querySelector("svg.week-chart__svg")!;
    expect(svg).toHaveAttribute("aria-hidden", "true");
    expect(svg.querySelector("[tabindex], a, button")).toBeNull();
  });
});

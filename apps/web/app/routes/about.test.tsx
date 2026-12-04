import { CHANCE_LEVELS, POWDER_THRESHOLD_CM } from "@pudersakert/core";
import { render, screen } from "@testing-library/react";
import { createRoutesStub } from "react-router";
import { describe, expect, it } from "vitest";
import { formatChanceLimits } from "../lib/format";
import { DRY_POWDER_LIMIT_TEXT, POWDER_QUALITIES } from "../lib/weather";
import About from "./about";

describe("om-sidan", () => {
  it("förklarar gränsvärdet och har källhänvisning med licens", async () => {
    const Stub = createRoutesStub([{ path: "/om", Component: About }]);
    render(<Stub initialEntries={["/om"]} />);
    expect(
      await screen.findByRole("heading", { level: 1, name: "Om datan" }),
    ).toBeInTheDocument();
    expect(
      screen.getAllByText(new RegExp(`${POWDER_THRESHOLD_CM} cm`)).length,
    ).toBeGreaterThan(0);
    expect(
      screen.getByRole("heading", { level: 2, name: "Så läser du siffrorna" }),
    ).toHaveAttribute("id", "sa-laser-du-siffrorna");
    expect(screen.getByText("Nysnö ett normalt år")).toBeInTheDocument();
    // Nivåerna och gränserna i procent kommer från CHANCE_LEVELS.
    for (const level of CHANCE_LEVELS) {
      expect(screen.getByText(level.label).closest("li")).toHaveTextContent(
        `${level.label}: puder ${formatChanceLimits(level)} av vintrarna`.replace(
          /\s+/g,
          " ",
        ),
      );
    }
    expect(
      screen.getByText(/hälften av vintrarna fick mer/),
    ).toBeInTheDocument();
    // Temperaturen och torrt puder, med gränsen från core och orden från POWDER_QUALITIES.
    expect(screen.getByText(/^Normalt \S+ °C$/)).toBeInTheDocument();
    expect(screen.getByText(/dygnet runt/)).toBeInTheDocument();
    expect(screen.getByText("Torrt puder").closest("div")).toHaveTextContent(
      `${DRY_POWDER_LIMIT_TEXT} eller kallare`.replace(/\s/g, " "),
    );
    expect(
      screen.getByText("Oftast torrt puder").closest("li"),
    ).toHaveTextContent(
      /Oftast torrt puder: minst 70\s% av puderdagarna var torra/,
    );
    for (const quality of POWDER_QUALITIES)
      expect(screen.getByText(quality.label)).toBeInTheDocument();
    expect(screen.getByText(/ERA5-Land/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Open-Meteo/ })).toHaveAttribute(
      "href",
      "https://open-meteo.com/",
    );
    expect(screen.getByRole("link", { name: /CC BY 4\.0/ })).toHaveAttribute(
      "href",
      "https://creativecommons.org/licenses/by/4.0/",
    );
    expect(
      screen.getByText(/Copernicus Climate Change Service/),
    ).toBeInTheDocument();
    expect(screen.getByText(/bearbetad/)).toBeInTheDocument();
  });
});

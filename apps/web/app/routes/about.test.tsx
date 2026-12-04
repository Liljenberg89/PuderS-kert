import { CHANCE_LEVELS, POWDER_THRESHOLD_CM } from "@pudersakert/core";
import { render, screen } from "@testing-library/react";
import { createRoutesStub } from "react-router";
import { describe, expect, it } from "vitest";
import { formatChanceLimits } from "../lib/format";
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

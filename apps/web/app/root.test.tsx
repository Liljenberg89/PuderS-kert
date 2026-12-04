import { render, screen, within } from "@testing-library/react";
import { createRoutesStub } from "react-router";
import { describe, expect, it } from "vitest";
import App from "./root";
import Home from "./routes/home";
import NotFound from "./routes/not-found";

function renderAt(path: string) {
  const Stub = createRoutesStub([
    {
      path: "/",
      Component: App,
      children: [
        { index: true, Component: Home },
        { path: "*", Component: NotFound },
      ],
    },
  ]);
  return render(<Stub initialEntries={[path]} />);
}

describe("layout", () => {
  it("har ordmärke som länkar till startsidan och en huvudmeny", async () => {
    renderAt("/");
    expect(
      await screen.findByRole("link", { name: "PuderSäkert" }),
    ).toHaveAttribute("href", "/");
    const nav = screen.getByRole("navigation", { name: "Huvudmeny" });
    expect(within(nav).getByRole("link", { name: "Orter" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("har sidfot med källhänvisning till Open-Meteo och licensen", async () => {
    renderAt("/");
    const footer = await screen.findByRole("contentinfo");
    expect(
      within(footer).getByRole("link", { name: /Open-Meteo/ }),
    ).toHaveAttribute("href", "https://open-meteo.com/");
    expect(
      within(footer).getByRole("link", { name: /CC BY 4\.0/ }),
    ).toHaveAttribute("href", "https://creativecommons.org/licenses/by/4.0/");
    expect(footer).toHaveTextContent(/bearbetad/);
  });
});

describe("startsidan", () => {
  it("visar ortnamnen", async () => {
    renderAt("/");
    // Avgränsat till ortkatalogen: med data står samma ort också i rankingen.
    const directory = await screen.findByRole("region", { name: "Alla orter" });
    expect(within(directory).getByText("Åre")).toBeInTheDocument();
    expect(within(directory).getByText("Chamonix")).toBeInTheDocument();
  });
});

describe("404", () => {
  it("säger att sidan inte finns och länkar till startsidan och orterna", async () => {
    renderAt("/finns-inte");
    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Sidan finns inte",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /Till startsidan/ }),
    ).toHaveAttribute("href", "/");
    expect(screen.getByRole("link", { name: "Åre" })).toHaveAttribute(
      "href",
      "/skidort/are",
    );
  });
});

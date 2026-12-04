import type { ResortWeeklyFile } from "@pudersakert/core";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createRoutesStub, useLocation } from "react-router";
import { describe, expect, it } from "vitest";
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

describe("startsidan", () => {
  it("visar bara österrikiska orter i rätt ordning för ?v=9&land=AT", async () => {
    renderAt("/?v=9&land=AT");
    expect(await rankedNames()).toEqual([
      "St. Anton am Arlberg",
      "Ischgl",
      "Kitzbühel",
    ]);
    expect(screen.getByText("9 av 10 år")).toBeInTheDocument();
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

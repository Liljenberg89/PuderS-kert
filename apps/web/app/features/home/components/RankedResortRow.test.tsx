import { getResort, type RankedResort } from "@pudersakert/core";
import { render, screen } from "@testing-library/react";
import { createRoutesStub } from "react-router";
import { describe, expect, it } from "vitest";
import { RankedResortRow } from "./RankedResortRow";

const resort = getResort("st-anton")!;

function renderRow(item: Partial<RankedResort>) {
  const full: RankedResort = {
    resort,
    safety: { hits: 9, seasons: 10, ratio: 0.9 },
    medianCm: 58,
    medianTempC: -8.4,
    dryShare: 0.8,
    ...item,
  };
  const Stub = createRoutesStub([
    {
      path: "/",
      Component: () => (
        <ol>
          <RankedResortRow
            item={full}
            rank={1}
            weeksParam="8"
            weeksText="v.8"
            favorite={false}
            onToggleFavorite={() => {}}
          />
        </ol>
      ),
    },
  ]);
  return render(<Stub initialEntries={["/"]} />);
}

describe("rad i rankingen", () => {
  it("visar temperaturen och att pudret oftast är torrt efter chansen", async () => {
    renderRow({});
    const row = (await screen.findByRole("listitem")) as HTMLElement;
    expect(row).toHaveTextContent(
      /Puder 9 av 10 vintrar.*Normalt −8\s°C · Oftast torrt puder/,
    );
  });

  it("säger blötare snö när få puderdagar var torra", async () => {
    renderRow({ dryShare: 0.2 });
    expect(await screen.findByText("Oftast blötare snö")).toBeInTheDocument();
  });

  it("visar bara temperaturen när för få vintrar gav puder", async () => {
    renderRow({ safety: { hits: 1, seasons: 10, ratio: 0.1 } });
    expect(await screen.findByText(/Normalt −8\s°C/)).toBeInTheDocument();
    expect(screen.queryByText(/torrt|blötare/)).not.toBeInTheDocument();
  });

  it("visar inget om vädret när värdena saknas", async () => {
    renderRow({ medianTempC: null, dryShare: null });
    await screen.findByRole("listitem");
    expect(screen.queryByText(/°C/)).not.toBeInTheDocument();
    expect(screen.queryByText(/torrt|blötare/)).not.toBeInTheDocument();
  });
});

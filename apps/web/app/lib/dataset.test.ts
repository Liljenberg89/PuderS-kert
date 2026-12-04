import { describe, expect, it } from "vitest";
import { createDataset } from "./dataset";

const file = (resortId: string) => ({
  formatVersion: 1,
  resortId,
  seasons: [],
});

describe("createDataset", () => {
  it("indexerar filerna per ort-id och ignorerar okända orter", () => {
    const dataset = createDataset(
      { "a/are.json": file("are"), "a/okand.json": file("okand") },
      { "a/meta.json": { formatVersion: 1 } },
    );
    expect([...dataset.files.keys()]).toEqual(["are"]);
    expect(dataset.meta).toEqual({ formatVersion: 1 });
  });

  it("ger meta null när data saknas", () => {
    expect(createDataset({}, {})).toEqual({ meta: null, files: new Map() });
  });
});

import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { FAVORITES_KEY, useFavorites } from "./favorites";

beforeEach(() => localStorage.clear());

describe("useFavorites", () => {
  it("sparar favoriter i localStorage", () => {
    const { result } = renderHook(() => useFavorites());
    expect(result.current.ids).toEqual([]);
    act(() => result.current.toggle("are"));
    expect(result.current.ids).toEqual(["are"]);
    expect(JSON.parse(localStorage.getItem(FAVORITES_KEY)!)).toEqual(["are"]);
    act(() => result.current.toggle("are"));
    expect(result.current.ids).toEqual([]);
  });

  it("ignorerar okända id och trasigt innehåll", () => {
    localStorage.setItem(
      FAVORITES_KEY,
      JSON.stringify(["are", "borttagen-ort", 7]),
    );
    expect(renderHook(() => useFavorites()).result.current.ids).toEqual([
      "are",
    ]);
    localStorage.setItem(FAVORITES_KEY, "inte json");
    expect(renderHook(() => useFavorites()).result.current.ids).toEqual([]);
  });

  it("delar tillstånd mellan komponenter", () => {
    const a = renderHook(() => useFavorites());
    const b = renderHook(() => useFavorites());
    act(() => a.result.current.toggle("salen"));
    expect(b.result.current.isFavorite("salen")).toBe(true);
  });
});

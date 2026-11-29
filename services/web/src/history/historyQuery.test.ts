import { describe, expect, it } from "vitest";

import {
  parseHistory,
  toHistoryParams,
  type HistoryQuery,
} from "./historyQuery";

const parse = (search: string) => parseHistory(new URLSearchParams(search));

describe("History in the URL", () => {
  it("defaults to Meals over 30 days, with nothing picked", () => {
    expect(parse("")).toEqual({
      tab: "meals",
      range: "30d",
      exercise: null,
      q: "",
      category: null,
    });
  });

  it("opens Exercise for a link from before ADR 0033, with an Exercise and no tab", () => {
    expect(parse("id=e1&name=Bench+Press")).toMatchObject({
      tab: "exercise",
      exercise: { id: "e1", name: "Bench Press" },
    });
  });

  it("reads each choice", () => {
    expect(
      parse(
        "tab=meals&range=1y&id=e1&name=Bench+Press&q=chicken&category=boba",
      ),
    ).toEqual({
      tab: "meals",
      range: "1y",
      exercise: { id: "e1", name: "Bench Press" },
      q: "chicken",
      category: "boba",
    });
  });

  it("opens a link from before drinks was renamed boba on Boba", () => {
    expect(parse("category=drinks").category).toBe("boba");
  });

  it("falls back field by field on a hand-edited URL", () => {
    expect(parse("tab=sleep&range=2w&id=e1&category=brunch")).toEqual({
      tab: "exercise",
      range: "30d",
      exercise: { id: "e1", name: "" },
      q: "",
      category: null,
    });
  });

  it("ignores the dash from before the Dashboard moved to Visuals", () => {
    expect(toHistoryParams(parse("range=90d&dash=open")).toString()).toBe(
      "range=90d",
    );
  });

  it("trims the filter, so a blank one is no filter", () => {
    expect(parse("q=+chicken+").q).toBe("chicken");
    expect(parse("q=+++").q).toBe("");
  });

  it("writes only what the reader would not infer", () => {
    const plain: HistoryQuery = {
      tab: "meals",
      range: "30d",
      exercise: null,
      q: "",
      category: null,
    };
    const bench = { id: "e1", name: "Bench Press" };
    expect(toHistoryParams(plain).toString()).toBe("");
    expect(toHistoryParams({ ...plain, tab: "exercise" }).toString()).toBe(
      "tab=exercise",
    );
    // A picked Exercise implies the Exercise tab, so only Meals is written.
    expect(
      toHistoryParams({
        ...plain,
        tab: "exercise",
        exercise: bench,
      }).toString(),
    ).toBe("id=e1&name=Bench+Press");
    expect(
      toHistoryParams({
        tab: "meals",
        range: "all",
        exercise: bench,
        q: "BBQ & chicken",
        category: "dessert",
      }).toString(),
    ).toBe(
      "tab=meals&range=all&id=e1&name=Bench+Press&q=BBQ+%26+chicken&category=dessert",
    );
  });

  it.each([
    "",
    "tab=exercise",
    "range=90d",
    "id=e1&name=Squat",
    "tab=meals&range=90d&id=e1&name=Squat",
    "q=chicken",
    "tab=exercise&q=C%2B%2B",
    "category=ate_out",
    "tab=exercise&category=boba",
  ])("round-trips %j", (search) => {
    const query = parse(search);
    expect(parse(toHistoryParams(query).toString())).toEqual(query);
  });
});

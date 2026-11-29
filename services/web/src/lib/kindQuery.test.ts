import { describe, expect, it } from "vitest";

import { parseKindQuery, rangeStart, toKindParams } from "./kindQuery";

const parse = (search: string) => parseKindQuery(new URLSearchParams(search));

describe("the kind, Range and Exercise in the URL", () => {
  it("ignores params that belong to one screen only", () => {
    expect(parse("q=chicken&category=boba&dash=open")).toEqual({
      tab: "meals",
      range: "30d",
      exercise: null,
    });
  });

  it.each(["", "tab=exercise", "range=1y", "tab=meals&id=e1&name=Squat"])(
    "round-trips %j",
    (search) => {
      const query = parse(search);
      expect(toKindParams(query).toString()).toBe(search);
    },
  );
});

describe("rangeStart", () => {
  it("counts today as one of the Days", () => {
    expect(rangeStart("7d", "2026-11-15")).toBe("2026-11-09");
    expect(rangeStart("30d", "2026-11-15")).toBe("2026-10-17");
    expect(rangeStart("60d", "2026-11-15")).toBe("2026-09-17");
    expect(rangeStart("90d", "2026-11-15")).toBe("2026-08-18");
    expect(rangeStart("1y", "2026-11-15")).toBe("2025-11-16");
  });

  it("has no start for all of history", () => {
    expect(rangeStart("all", "2026-11-15")).toBeNull();
  });
});

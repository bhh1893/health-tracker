import { addDays } from "./day";

// The part of the URL that History and Visuals share (ADR 0044): which kind, over
// which Range, for which Exercise. Each tab keeps its own copy in its own URL, so
// the bar's tab memory (ADR 0031) returns each to where it was left, and the two
// never change each other.

export type Kind = "exercise" | "meals";

// The picked Exercise. The name rides along so a reload can show it without a
// request.
export interface Picked {
  id: string;
  name: string;
}

export type RangeName = "7d" | "30d" | "60d" | "90d" | "1y" | "all";

export interface KindQuery {
  tab: Kind;
  range: RangeName;
  // The picked Exercise. Kept while the Meals tab is shown, so switching back
  // returns to the same Exercise.
  exercise: Picked | null;
}

export const KINDS = [
  { id: "meals", label: "Meals" },
  { id: "exercise", label: "Exercise" },
] as const satisfies readonly { id: Kind; label: string }[];

export const RANGES = [
  { id: "7d", label: "7 days" },
  { id: "30d", label: "30 days" },
  { id: "60d", label: "60 days" },
  { id: "90d", label: "90 days" },
  { id: "1y", label: "1 year" },
  { id: "all", label: "All" },
] as const satisfies readonly { id: RangeName; label: string }[];

export const RANGE_DAYS: Record<Exclude<RangeName, "all">, number> = {
  "7d": 7,
  "30d": 30,
  "60d": 60,
  "90d": 90,
  "1y": 365,
};

const DEFAULT_RANGE = "30d";

// The tab a URL with no valid `tab` opens. Meals, except that a picked Exercise
// means Exercise: before ADR 0033 the default was Exercise and its URLs never
// wrote `tab`, so a saved Exercise chart still opens on its chart.
function impliedTab(exercise: Picked | null): Kind {
  return exercise === null ? "meals" : "exercise";
}

// The first Day of a range that ends today, both ends included: "30 days" is today
// and the 29 Days before it. Null for all of history, which has no fixed start.
export function rangeStart(range: RangeName, today: string) {
  return range === "all" ? null : addDays(today, 1 - RANGE_DAYS[range]);
}

// Never throws: a hand-edited or stale URL falls back to defaults field by field.
export function parseKindQuery(params: URLSearchParams): KindQuery {
  const id = params.get("id");
  const exercise = id === null ? null : { id, name: params.get("name") ?? "" };
  return {
    tab:
      KINDS.find(({ id }) => id === params.get("tab"))?.id ??
      impliedTab(exercise),
    range:
      RANGES.find(({ id }) => id === params.get("range"))?.id ?? DEFAULT_RANGE,
    exercise,
  };
}

// Writes only what the reader would not infer, so the plain screen has no query.
// `tab` is written when it differs from the implied one: Meals with an Exercise
// still picked needs `tab=meals`, or the reader would open Exercise.
export function toKindParams(query: KindQuery) {
  const params = new URLSearchParams();
  if (query.tab !== impliedTab(query.exercise)) {
    params.set("tab", query.tab);
  }
  if (query.range !== DEFAULT_RANGE) {
    params.set("range", query.range);
  }
  if (query.exercise !== null) {
    params.set("id", query.exercise.id);
    params.set("name", query.exercise.name);
  }
  return params;
}

import {
  parseCategory,
  type RestaurantCategory,
} from "../catalog/restaurantCategory";
import { parseKindQuery, toKindParams, type KindQuery } from "../lib/kindQuery";

// What the History screen shows, all of it in the URL (ADR 0033): a reload, the
// Back button and the bar's tab memory (ADR 0031) all return to the same view.
// The kind, Range and Exercise read the same params as Visuals (lib/kindQuery);
// the Meals filters are History's own. A `dash` from before ADR 0044 is ignored:
// the Dashboard moved to Visuals.
export interface HistoryQuery extends KindQuery {
  // The Meals filter (`q`), already trimmed. Empty when there is none. Kept while
  // the Exercise tab is shown, like the Exercise pick on Meals.
  q: string;
  // The Meals Category chip (`category`), or null for none (ADR 0041). Kept while
  // the Exercise tab is shown, like `q`.
  category: RestaurantCategory | null;
}

// Never throws: a hand-edited or stale URL falls back to defaults field by field.
export function parseHistory(params: URLSearchParams): HistoryQuery {
  return {
    ...parseKindQuery(params),
    q: params.get("q")?.trim() ?? "",
    category: parseCategory(params.get("category")),
  };
}

// Writes only what the reader would not infer, so the plain screen is /history.
export function toHistoryParams(query: HistoryQuery) {
  const params = toKindParams(query);
  if (query.q !== "") {
    params.set("q", query.q);
  }
  if (query.category !== null) {
    params.set("category", query.category);
  }
  return params;
}

// What an old Search URL (`/history/search`, `/search`) means on History (ADR
// 0033). A picked Food becomes the Meals filter by its name; a picked Exercise
// stays picked. Everything else, Search's ranges included, has no match here and
// falls to the defaults.
export function fromOldSearch(params: URLSearchParams): HistoryQuery {
  const query = parseHistory(new URLSearchParams());
  const what = params.get("what");
  const id = params.get("id");
  const name = params.get("name")?.trim() ?? "";
  if (id === null || name === "") {
    return query;
  }
  if (what === "food") {
    return { ...query, tab: "meals", q: name };
  }
  if (what === "exercise") {
    return { ...query, tab: "exercise", exercise: { id, name } };
  }
  return query;
}

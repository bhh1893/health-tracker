import type { ReactNode } from "react";
import { useSearchParams } from "react-router";

import { CatalogComboBox } from "../catalog/CatalogComboBox";
import { exerciseCatalog, type CatalogItem } from "../catalog/catalogs";
import { CategoryChips } from "../catalog/CategoryChips";
import { RecentChips } from "../catalog/RecentChips";
import { useToday } from "../lib/useToday";
import { RangeSelect } from "../components/RangeSelect";
import { Segments } from "../components/Segments";
import { KINDS, rangeStart } from "../lib/kindQuery";
import { ExerciseDays } from "./ExerciseDays";
import { MealDays } from "./MealDays";
import { MealFilter } from "./MealFilter";
import {
  parseHistory,
  toHistoryParams,
  type HistoryQuery,
} from "./historyQuery";

// ADR 0033's History frame: Meals | Exercise across a full row, then the kind's
// search field with the Range beside it, then Recent Days. The Dashboard has its
// own tab, Visuals (ADR 0044). Every choice lives in the URL, so this screen holds
// no state of its own.
export function HistoryScreen() {
  const [params, setParams] = useSearchParams();
  const today = useToday();
  const query = parseHistory(params);
  const from = rangeStart(query.range, today);

  // Replace, not push: the phone's Back should leave History, not undo each tap.
  function update(change: Partial<HistoryQuery>) {
    setParams(toHistoryParams({ ...query, ...change }), { replace: true });
  }

  function pickExercise(item: CatalogItem | null) {
    update({ exercise: item && { id: item.id, name: item.name } });
  }

  // The search field takes three quarters of the row, the Range the last quarter.
  // Both have a label above, so their boxes line up.
  const searchRow = (field: ReactNode) => (
    <div className="flex gap-2">
      <div className="min-w-0 basis-3/4">{field}</div>
      <RangeSelect
        value={query.range}
        onChange={(range) => {
          update({ range });
        }}
        className="basis-1/4"
      />
    </div>
  );

  // Each kind's filters: what narrows the Days below, so it stays pinned with them.
  const filters =
    query.tab === "meals" ? (
      <>
        {searchRow(
          <MealFilter
            value={query.q}
            onCommit={(q) => {
              update({ q });
            }}
          />,
        )}
        {/* Only Days with a Restaurant of one Category (ADR 0041). A group,
            so a screen reader hears what the three chips choose. */}
        <div
          role="group"
          aria-label="Restaurant Category"
          className="flex flex-wrap gap-2"
        >
          <CategoryChips
            value={query.category}
            onChange={(category) => {
              update({ category });
            }}
          />
        </div>
      </>
    ) : (
      // Read-only: History never creates an Exercise, and an archived one
      // still has history worth charting.
      searchRow(
        <CatalogComboBox
          catalog={exerciseCatalog}
          canCreate={false}
          value={query.exercise && { ...query.exercise, archived: false }}
          onChange={pickExercise}
        />,
      )
    );

  return (
    <main className="mx-auto flex max-w-md flex-col gap-4 px-4 pb-4">
      {/* Pinned down to the filters while the Days scroll under it (ADR 0033),
          like a Catalog page: sticky, so the page keeps one scroll and the phone's
          own gestures (tap the status bar to go to the top). It owns the page's
          top padding, so nothing shows above it once stuck, and an opaque
          background hides the rows passing under. z-10 stays under the tab bar
          (z-40) and sheets (z-50). */}
      <div className="sticky top-0 z-10 flex flex-col gap-4 border-b border-edge bg-page pt-4 pb-4">
        {/* No Back link: History is the tab's root, and the bar leaves it. */}
        <h1 className="text-center text-xl font-semibold text-action-ink">
          History
        </h1>

        <Segments
          label="Kind"
          options={KINDS}
          value={query.tab}
          onChange={(tab) => {
            update({ tab });
          }}
        />

        {filters}
      </div>

      {query.tab === "meals" ? (
        // Keyed on the Range and the filters, so each new list starts with every
        // Day closed, like a first visit.
        <MealDays
          key={`${from ?? "all"} ${query.q} ${query.category ?? ""}`}
          from={from}
          to={today}
          q={query.q}
          category={query.category}
        />
      ) : query.exercise === null ? (
        // The pick is required (ADR 0033): with no `id` in the URL, the screen
        // is this empty state and asks the API for no Sessions.
        <>
          <RecentChips
            catalog={exerciseCatalog}
            title="Recent"
            includeArchived
            onPick={pickExercise}
          />
          <p className="mt-6 text-center text-muted">
            Pick an Exercise to see its Sessions.
          </p>
        </>
      ) : (
        // Keyed like Meals, and per Exercise too, so a new pick starts with
        // every Day closed.
        <ExerciseDays
          key={`${query.exercise.id} ${from ?? "all"}`}
          exerciseId={query.exercise.id}
          from={from}
          to={today}
        />
      )}
    </main>
  );
}

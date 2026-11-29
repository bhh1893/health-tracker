import { lazy, Suspense } from "react";
import { useSearchParams } from "react-router";

import { CatalogComboBox } from "../catalog/CatalogComboBox";
import { exerciseCatalog, type CatalogItem } from "../catalog/catalogs";
import { RecentChips } from "../catalog/RecentChips";
import { RangeSelect } from "../components/RangeSelect";
import { Segments } from "../components/Segments";
import {
  KINDS,
  parseKindQuery,
  rangeStart,
  toKindParams,
  type KindQuery,
} from "../lib/kindQuery";
import { useToday } from "../lib/useToday";
import { loadDashboard } from "./loadDashboard";

// React.lazy calls loadDashboard on the first render of <Dashboard>, and suspends
// until the chunk arrives. The frame above it renders at once.
const Dashboard = lazy(loadDashboard);

// ADR 0044's Visuals tab: ADR 0024's tiles and charts, framed like History. Meals
// | Exercise and the Range are pinned on top; on Exercise the picker sits beside
// the Range. Every choice lives in the URL, in the params History reads too, so an
// old /dashboards link opens the same chart here.
export function VisualsScreen() {
  const [params, setParams] = useSearchParams();
  const today = useToday();
  const query = parseKindQuery(params);
  const from = rangeStart(query.range, today);

  // Replace, not push: the phone's Back should leave Visuals, not undo each tap.
  function update(change: Partial<KindQuery>) {
    setParams(toKindParams({ ...query, ...change }), { replace: true });
  }

  function pickExercise(item: CatalogItem | null) {
    update({ exercise: item && { id: item.id, name: item.name } });
  }

  const rangeSelect = (className: string) => (
    <RangeSelect
      value={query.range}
      onChange={(range) => {
        update({ range });
      }}
      className={className}
    />
  );

  return (
    <main className="mx-auto flex max-w-md flex-col gap-4 px-4 pb-4">
      {/* Pinned like History's frame (ADR 0033): sticky, so the page keeps one
          scroll, with an opaque background that hides the charts passing under.
          z-10 stays under the tab bar (z-40) and sheets (z-50). */}
      <div className="sticky top-0 z-10 flex flex-col gap-4 border-b border-edge bg-page pt-4 pb-4">
        {/* No Back link: Visuals is the tab's root, and the bar leaves it. */}
        <h1 className="text-center text-xl font-semibold text-action-ink">
          Visuals
        </h1>

        <Segments
          label="Kind"
          options={KINDS}
          value={query.tab}
          onChange={(tab) => {
            update({ tab });
          }}
        />

        {query.tab === "meals" ? (
          rangeSelect("")
        ) : (
          // The picker takes three quarters of the row, as on History. Read-only:
          // Visuals never creates an Exercise, and an archived one still has
          // history worth charting.
          <div className="flex gap-2">
            <div className="min-w-0 basis-3/4">
              <CatalogComboBox
                catalog={exerciseCatalog}
                canCreate={false}
                value={query.exercise && { ...query.exercise, archived: false }}
                onChange={pickExercise}
              />
            </div>
            {rangeSelect("basis-1/4")}
          </div>
        )}
      </div>

      {query.tab === "exercise" && query.exercise === null ? (
        // The pick is required (ADR 0033): with no `id` in the URL, the screen is
        // this empty state and loads neither the chart chunk nor any Sessions.
        <>
          <RecentChips
            catalog={exerciseCatalog}
            title="Recent"
            includeArchived
            onPick={pickExercise}
          />
          <p className="mt-6 text-center text-muted">
            Pick an Exercise to see its charts.
          </p>
        </>
      ) : (
        <Suspense
          fallback={
            <p role="status" className="text-faint">
              Loading...
            </p>
          }
        >
          <Dashboard
            exercise={query.tab === "meals" ? null : query.exercise}
            from={from}
            to={today}
          />
        </Suspense>
      )}
    </main>
  );
}

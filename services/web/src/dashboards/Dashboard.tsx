import type { Picked } from "../lib/kindQuery";
import { ExerciseDashboard } from "./ExerciseDashboard";
import { MealsDashboard } from "./MealsDashboard";

export interface DashboardProps {
  // The picked Exercise, or null for the Meals dashboard.
  exercise: Picked | null;
  // Null means all of history.
  from: string | null;
  to: string;
}

// The body of the Visuals tab (ADR 0024's tiles and charts), and the entry of its
// own chunk: Visuals imports this file with import() on its first visit, so the
// chart library loads then and not with the app (ADR 0044). Nothing outside this
// folder may import it statically, or the chart library would join the main
// bundle again.
export default function Dashboard({ exercise, from, to }: DashboardProps) {
  return exercise === null ? (
    <MealsDashboard from={from} to={to} />
  ) : (
    <ExerciseDashboard
      // Remounted per Exercise, so one's chart never shows under another's name.
      key={exercise.id}
      exerciseId={exercise.id}
      from={from}
      to={to}
    />
  );
}

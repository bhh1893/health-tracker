import { Button } from "react-aria-components";
import { Link, Navigate, Route, Routes } from "react-router";

import { isSignupClosed, useMe } from "./auth/me";
import { CATALOGS } from "./catalog/catalogs";
import { PendingScreen } from "./auth/PendingScreen";
import { SignupClosedScreen } from "./auth/SignupClosedScreen";
import { ProblemAlert } from "./components/ProblemAlert";
import { ExerciseWindow } from "./exercise/ExerciseWindow";
import { HistoryScreen } from "./history/HistoryScreen";
import { SearchRedirect } from "./history/SearchRedirect";
import { MealsWindow } from "./meals/MealsWindow";
import { CatalogPage } from "./profile/CatalogPage";
import { ProfileScreen } from "./profile/ProfileScreen";
import { VisualsScreen } from "./visuals/VisualsScreen";
import { WindowLayout } from "./screens/WindowLayout";
import { AppShell } from "./shell/AppShell";
import { RedirectKeepingQuery } from "./shell/RedirectKeepingQuery";

function NotFound() {
  return (
    <main className="mx-auto flex max-w-md flex-col gap-4 p-6">
      <h1 className="text-2xl font-semibold">Page not found</h1>
      <Link className="text-action-ink underline" to="/">
        Back to start
      </Link>
    </main>
  );
}

function Loading() {
  return (
    <p role="status" className="p-4 text-faint">
      Loading...
    </p>
  );
}

export function App() {
  // The page only loads with a session (ADR 0021), so the one open question is the
  // Role. Asked before any screen renders: a Pending person would otherwise see every
  // screen fail with 403. A 401 never reaches here; the API client reloads into
  // sign-in first.
  const me = useMe();

  if (me.data === undefined) {
    // An answer, not a failure: no "Try again", since the brake stays closed until
    // the Admin opens it. A reload asks again.
    if (isSignupClosed(me.error)) {
      return <SignupClosedScreen />;
    }
    if (me.isError) {
      return (
        <main className="mx-auto flex max-w-md flex-col gap-4 p-6">
          <ProblemAlert error={me.error} />
          <Button
            className="rounded-xl bg-action px-4 py-3 text-base text-on-fill data-[pressed]:bg-action-pressed"
            onPress={() => void me.refetch()}
          >
            Try again
          </Button>
        </main>
      );
    }
    return <Loading />;
  }

  // Replaces the routes rather than redirecting, so the URL survives: a deep link
  // opened while Pending lands on the same Day once approved.
  if (me.data.role === "pending") {
    return (
      <PendingScreen
        email={me.data.email}
        checking={me.isFetching}
        error={me.error}
        onCheckAgain={() => void me.refetch()}
      />
    );
  }

  return (
    <Routes>
      <Route path="/" element={<Navigate to="/meals" replace />} />
      {/* Old paths, kept forever (ADR 0031). Search's URLs are translated, not
          passed through, since History reads its params differently (ADR 0033).
          The Dashboards' pass through: Visuals reads them as they were (ADR 0044). */}
      <Route path="/search" element={<SearchRedirect />} />
      <Route path="/history/search" element={<SearchRedirect />} />
      <Route
        path="/dashboards"
        element={<RedirectKeepingQuery to="/visuals" />}
      />
      <Route element={<AppShell />}>
        {/* Add */}
        <Route element={<WindowLayout />}>
          <Route path="/exercise" element={<ExerciseWindow />} />
          <Route path="/meals" element={<MealsWindow />} />
        </Route>
        {/* History */}
        <Route path="/history" element={<HistoryScreen />} />
        {/* Visuals. The chart library loads only on the first visit (ADR 0044);
            the screen's frame ships with the app, so it draws at once. */}
        <Route path="/visuals" element={<VisualsScreen />} />
        {/* Profile */}
        <Route path="/profile" element={<ProfileScreen />} />
        {CATALOGS.map((catalog) => (
          <Route
            key={catalog.key}
            path={catalog.page}
            // Keyed too, so moving between two Catalog pages never carries an
            // open sheet from one to the other.
            element={<CatalogPage key={catalog.key} catalog={catalog} />}
          />
        ))}
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}

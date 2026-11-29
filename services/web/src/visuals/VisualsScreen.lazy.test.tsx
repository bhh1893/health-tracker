import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { expect, it, vi } from "vitest";

import { renderAt } from "../test-render";
import { server } from "../test-server";
import { loadDashboard } from "./loadDashboard";
import { VisualsScreen } from "./VisualsScreen";

// A spy that still runs the real import(), so the screen behaves as in
// production and the test can see when the chunk was asked for.
vi.mock("./loadDashboard", { spy: true });

// Its own file: React.lazy calls its loader once per module instance, so a test
// before this one that showed a chart would leave nothing to observe.
it("imports the chart chunk only once a chart shows, not for the Exercise prompt", async () => {
  server.use(
    http.get("*/api/v1/days", () => HttpResponse.json([])),
    http.get("*/api/v1/meals", () =>
      HttpResponse.json({ items: [], next_cursor: null }),
    ),
  );
  renderAt("/visuals?tab=exercise", <VisualsScreen />);
  // React.lazy calls its loader during the render that first shows the lazy
  // component, so a screen that rendered it would already have called it here.
  expect(loadDashboard).not.toHaveBeenCalled();

  await userEvent.click(screen.getByRole("radio", { name: "Meals" }));

  expect(loadDashboard).toHaveBeenCalledOnce();
  expect(
    await screen.findByText("No Meals in this range."),
  ).toBeInTheDocument();
});

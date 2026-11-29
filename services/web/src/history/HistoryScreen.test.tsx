import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it } from "vitest";

import { bench } from "../test-handlers";
import { renderAt } from "../test-render";
import { server } from "../test-server";
import { HistoryScreen } from "./HistoryScreen";

// The lists themselves are covered by RecentDays.test.tsx, MealDays.test.tsx and
// ExerciseDays.test.tsx; here the endpoints only need an answer.
beforeEach(() => {
  server.use(
    http.get("*/api/v1/meal-days", () =>
      HttpResponse.json({ items: [], next_cursor: null }),
    ),
    http.get("*/api/v1/exercises/:id/sessions", () => HttpResponse.json([])),
    http.get("*/api/v1/exercises", () => HttpResponse.json([bench])),
  );
});

const url = () => screen.getByLabelText("url");
const range = () => screen.getByRole("combobox", { name: "Range" });
const benchUrl = `id=${bench.id}&name=Bench+Press`;

describe("the History frame", () => {
  it("opens on Meals over 30 days, with no Dashboard", () => {
    renderAt("/history", <HistoryScreen />);

    expect(
      screen.getByRole("heading", { level: 1, name: "History" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Meals" })).toBeChecked();
    expect(range()).toHaveValue("30d");
    // The Dashboard has its own tab now (ADR 0044).
    expect(
      screen.queryByRole("button", { name: /^Dashboard/ }),
    ).not.toBeInTheDocument();
  });

  it("opens Exercise for a link with an Exercise and no tab", () => {
    renderAt(`/history?${benchUrl}`, <HistoryScreen />);

    expect(screen.getByRole("radio", { name: "Exercise" })).toBeChecked();
    expect(screen.getByRole("combobox", { name: "Exercise" })).toHaveValue(
      "Bench Press",
    );
  });

  it("asks for an Exercise before showing any Sessions", () => {
    renderAt("/history?tab=exercise", <HistoryScreen />);

    expect(
      screen.getByText("Pick an Exercise to see its Sessions."),
    ).toBeInTheDocument();
  });

  it("drops the dash from before the Dashboard moved, on the first change", async () => {
    renderAt("/history?dash=open", <HistoryScreen />);

    await userEvent.selectOptions(range(), "90 days");

    expect(url()).toHaveTextContent(/^\/history\?range=90d$/);
  });

  it("keeps the Exercise and Range when switching kinds", async () => {
    renderAt(`/history?range=60d&${benchUrl}`, <HistoryScreen />);

    await userEvent.click(screen.getByRole("radio", { name: "Meals" }));

    expect(url()).toHaveTextContent(`/history?tab=meals&range=60d&${benchUrl}`);
  });
});

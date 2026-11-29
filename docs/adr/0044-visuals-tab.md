---
status: proposed
---

# Visuals: the Dashboard gets its own tab, and the bar reads Home | History | Visuals | Profile

The Dashboard (ADR 0024's tiles and charts) leaves History's collapsed section and becomes a fourth tab, **Visuals**, at `/visuals`. Its frame copies History's: a title, a Meals | Exercise toggle and the Range pinned on top, with the Exercise picker beside the Range on Exercise. The bar is reordered so Home, where the app opens, comes first. History keeps Recent Days and its filters and no longer loads the chart library at all. Asked for by the owner on 2026-11-29. It amends ADR 0024, ADR 0031 and ADR 0033.

Proposed, not accepted: written with the build, for review with the code.

## Shape

- **Bar:** Home | History | Visuals | Profile, left to right. Visuals' icon is a trend line on axes, the one History's Dashboard row used. Each tab is 4.5rem wide (was 5rem), so four fit a 320 px phone.
- **Route:** `/visuals`. Its URL holds `tab`, `range`, `id` and `name`, the same params and meanings as History's (ADR 0033), in one shared module (`lib/kindQuery.ts`). The plain screen is Meals over 30 days.
- **Own state per tab.** Visuals and History each keep their kind, Range and Exercise in their own URL. ADR 0031's tab memory returns each to where it was left; a change on one never moves the other.
- **Layout, top to bottom:** pinned frame (title, Meals | Exercise, then the Range on Meals or the Exercise picker with the Range on Exercise), then the charts and tiles. Nothing below is pinned: the charts are the page.
- **Exercise needs a pick (ADR 0033's rule).** With none, Visuals shows recent-Exercise chips and "Pick an Exercise to see its charts.", and loads neither the chart chunk nor any Sessions.
- **Code splitting.** The screen's frame ships with the app, so it draws at once; the chart chunk loads the first time a chart shows. Home and History never load it.
- **Redirects.** `/dashboards` now goes to `/visuals`, query included. Its params already mean the same thing there, so nothing is translated (ADR 0031's contract). A `dash=open` on an old History URL is ignored and dropped on the next change: the page still opens, just without the section.

## Considered Options

- **Keep the Dashboard in History (ADR 0033).** Rejected by the owner: opening a collapsed section each time hid the charts, and an open one pushed Recent Days down.
- **One shared URL state for History and Visuals.** Rejected: picking a Range to read a trend would silently change which Days History lists, and the bar's per-tab memory would stop meaning "where I left this tab".
- **Load the whole Visuals screen lazily, frame included.** Rejected: the toggle and Range would wait on a 370 kB chunk on the first visit. Splitting at the charts keeps the frame instant at the same cost.

## Consequences

- History's first paint no longer makes the `GET /days` call its closed Dashboard row made for the average hint.
- The Meals filter can no longer be mistaken for narrowing the charts: they sit on another tab.
- The bar's tabs are narrower; a longer label than "History" would need the width revisited.

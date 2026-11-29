---
status: proposed
---

# Restaurants have a Category: ate out, drinks or dessert

Every Restaurant gets one Category, **ate out**, **drinks** or **dessert**, separate from the Meal's label. A new Restaurant starts as ate out; the User changes it on the Restaurant's sheet in Profile. The Category is shown and filtered on, and changes no number: a Restaurant Day still counts as the User's flat Restaurant Day calories whatever its Categories. It amends ADR 0008, ADR 0032 and ADR 0033.

## Shape

### Data

- **`restaurants.category text NOT NULL DEFAULT 'ate_out'`**, with `CHECK (category IN ('ate_out', 'drinks', 'dessert'))`. Postgres 11+ stores a constant default once instead of rewriting rows, so the migration is instant and every existing Restaurant becomes ate out.
- **One migration, no contract step.** The column only adds; nothing old stops being read.
- **The Category belongs to the Restaurant, not the Meal.** A Meal's Categories are its Restaurants' Categories.

### API (additive within `/api/v1`, ADR 0006)

- A Restaurant, from `GET /restaurants`, `GET /restaurants/{id}` and its writes, gains `category: "ate_out" | "drinks" | "dessert"`.
- `PUT /restaurants/{id}` accepts an optional `category`, default `ate_out`. Logging creates Restaurants this way and never sends it. `PATCH /restaurants/{id}` accepts `category` beside `name` and `archived`. Any other value is `422`.
- A Restaurant Meal's `restaurants` entries gain `category`, so a Meal is drawn without a second request. Foods and Exercises keep the plain `CatalogRef`.
- `GET /meal-days` gains `category`, one value. It keeps the Days with at least one Restaurant of that Category. With `q`, a Day must match both.

### Profile (ADR 0032)

- **The Restaurant sheet** gains a Category picker under the name: a three-option segmented control, Ate out | Drinks | Dessert. Save sends it with the name in one `PATCH`.
- **The Restaurants page** shows each row's Category as a tag, and gains Ate out | Drinks | Dessert filter chips in the URL (`?category=`), filtered in the browser like the search box.

### Showing it (ADR 0008, ADR 0033)

- **A Meal card and History** show each Restaurant's Category next to its name, as a small tag.
- **A Restaurant Day's badge** in Recent Days and the Day total names the Day's Categories in a fixed order, e.g. "drinks" or "ate out, dessert", instead of always "ate out".
- **History's Meals tab** gains the same three chips beside the filter field, as `?category=` in the URL. Like `q`, it narrows Recent Days and never the Dashboard.
- **The chart and tiles** say "restaurant" where they said "ate out", since they count Restaurant Days of any Category.

## Considered Options

- **The Category on the Meal.** One place can be dinner one night and drinks the next. Rejected for now: the owner asked for it on the Restaurant, and set once per place it costs nothing at logging time. If a place often changes role, a per-Meal override can be added later without breaking this.
- **A Postgres enum type.** Rejected: adding a value needs `ALTER TYPE`, and removing one means rebuilding the type. A `CHECK` on `text` changes with one ordinary migration.
- **User-defined Categories (a `restaurant_categories` table).** Rejected: the owner named three, and fixed values let the client draw chips and tags without asking.
- **Flat calories per Category** (e.g. drinks 600, dessert 500). Rejected by the owner for now. It is the natural next step, and this data model already supports it.
- **A Profile setting for which Category new Restaurants start as.** Not needed: almost every new Restaurant is somewhere to eat.

## Consequences

- **A drinks-only or dessert-only Day is still a Restaurant Day**, counted at the full flat calories (ADR 0023). The new badge at least says why a Day ran high.
- Every existing Restaurant starts as ate out. Bars and dessert shops must be changed by hand once in Profile.
- A Restaurant's Category is current, not historical: changing it relabels every past Meal there, the same way renaming does.
- Two deploys, in order: `api` (column, fields, filter), then `web`. `web` deployed first would send `?category=` to an `api` that ignores it.

## Amendment: boba and coffee

Changed 2026-11-29 by the owner. The Categories become **ate out**, **boba**, **coffee** and **dessert**: drinks is renamed boba, and coffee is new. Every Restaurant saved as drinks becomes boba. The Restaurants page, the sheet and History show four chips and four options in that order.

- **Dining:** ate out is shown as **Dining**, a noun like the other three. Only the label changes: the stored and returned value stays `ate_out`, since no one sees it and renaming it would take another expand and contract.
- **Icons:** dining keeps the fork and knife; boba is a cup with a straw and pearls, coffee a takeaway cup, dessert a single-scoop cone. `web` keeps them in a `Record` keyed by Category, so a Category without an icon fails the type check instead of drawing nothing. A drumstick was tried for dining and turned down.
- **A real rename, not a new label.** The stored and returned value becomes `boba`, so the database, the API and URLs say what they mean. Within `/api/v1` (ADR 0006) a published value cannot just go away, so `"drinks"` stays accepted on `PUT`, `PATCH` and `GET /meal-days?category=`, meaning boba, and is never returned again. A `/history?category=drinks` link opens Boba.
- **Expand, then contract** (ADR 0034's pattern), because the migration job runs before new pods start and the old pods keep serving meanwhile:
  1. **Expand (`api`):** migration 0008 also allows `boba` and `coffee`. No row moves. `api` accepts and returns all five values, so an old pod never reads one it does not know.
  2. **Contract (`api` and `web` together):** migration 0009 moves `drinks` to `boba` and stops allowing `drinks`. `api` stops returning it and maps it to boba on input. `web` shows the four. Pods still on step 1 already know boba, so the rollout reads cleanly.

### Considered

- **Keep `drinks` and only show "Boba".** No migration and no rollout risk, but `drinks` would mean boba in the database, the API and every URL for good. Rejected by the owner.
- **One step.** Moving rows in the same deploy that teaches `api` about boba makes old pods fail every read of a moved Restaurant until they are replaced.
- **Hold `drinks` in the CHECK through the contract deploy too.** That would close one last gap: during the contract rollout, an old pod asked to set a Restaurant to drinks writes `drinks` and the new CHECK refuses it (a 500). It takes a third deploy to close a minute-long window for one rare action, so it is accepted instead.

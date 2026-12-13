# Data format

Everything about a recipe lives in its own file in `site/data/recipes/`. The page does not read these files one by one: it reads `site/data/book.json`, a bundle built from all of them (and from the drawings) by `scripts/build_book.py`. Run the script after every change to `site/data/` or `site/icons/`; the tests fail while the bundle is out of date.

## Files

| File | Holds |
|---|---|
| `site/data/book.json` | the bundle the page loads: every file below joined as `site/js/data.js` needs them, with each drawing in place of its file name, and `built`, a hash of the source files. Generated, never edited by hand. |
| `site/data/catalogue.json` | `sections`: supermarket sections in shop order, each `{n: name, icon: file in icons/}`; `items`: the shopping catalogue |
| `site/data/cuisines.json` | the cuisines a recipe can belong to, in the order the filter shows them |
| `site/data/mains.json` | the main ingredients a recipe can have, in the order the filter shows them |
| `site/data/diets.json` | diet filters: `{id, n: name, no: [flags the diet excludes]}` |
| `site/data/notes.json` | `kinds`: the note types, `{n: label, icon: file in icons/}`; `notes`: general notes, `{k: type, t: title, d: text, ing: [catalogue ids], cats: [categories]}`, shown on every recipe that uses one of the items or is in one of the categories |
| `site/data/categories.json` | the recipe categories, in the order the filter shows them |
| `site/data/pantry/` | the Pantry tab. `index.json` holds `pantries` (the sub-tabs, `{id, n: name, d?: one line under the tabs}`; each has its own file of cards, `<id>.json`), `make` (the label of the make-it badge), `general` (general gluten status → `{t: label, c: colour class}`: `free`, `contains`, `varies`), `brand` (a brand's gluten status: `cert` labelled gluten-free, `listed` no gluten listed but not certified, `check` label not checked yet, `pending`, `no`), `sections`. Each pantry file is a list of cards, in page order: `{id, s: section, n: name, native?: {t, r}, rec?: recipe that makes it at home (or, when it usually contains gluten, the substitute), guide?: {t, url}, what: one sentence on what it is, kinds?: [{n, native: {t, r}, tag, d, svg}] (a card with kinds spans two columns), how?: how it is used in the cuisine, keep?: storage, look?: what to look for when buying, gn: general gluten status, gtext?: the reason, never repeating the badge, sub?: GF substitute (only when gn is contains), brands?: [{n?: brand, gf: brand status, why?: the evidence (label checked, certified, declares wheat), shops?: [{t, url?, online?: 1}]}], note?: anything else, c: [catalogue ids it stands for]}`. Card order on the page: name; make-it and guide badges; used in; what it is; kinds; how it is used; storage; what to look for; gluten; GF substitute; each brand with its status and shops; note. The "pantry" link on a recipe ingredient opens the card of what it is: the card whose `rec` is the ingredient's `rec`, otherwise the card whose `c` holds its shopping item. A card's "Used in" lists the recipes with an ingredient that opens it. Each shopping item is on one card at most. |
| `site/data/combos.json` | tips shown when all the listed recipes are cooked together: `{ids: [recipe ids], t: text}` |
| `site/data/recipes/index.json` | the recipe ids, in the order the page lists them |
| `site/data/recipes/<id>.json` | one recipe |
| `site/icons/*.svg` | drawings: recipe pictures (88 × 88), version and section icons (44 × 44) |

## Catalogue items

`id: {n: name, s: section name, u: unit, hint?, has?: [flags], may?: [flags]}`

- Units: `g`, `ml`, `tsp`, `tbsp`, `""` (a count), `bag`, `bar`.
- `has`: diet flags the item always carries. `may`: flags that depend on the brand (shown as "check the label"). Flags in use: meat, fish, dairy, egg, honey, nuts, soy.
- Every recipe is gluten-free, so no item carries a gluten flag (the tests check this). Gluten advice is the item's `gluten` field, shown as a badge on recipes and on the shopping list: `"cert"` ("certified GF") for an item that must be certified gluten-free (oats, flour, noodles), `"check"` ("check the label") for an item where some or most brands contain gluten, so the label must say gluten-free or list no gluten (soy sauce, stock, dried shrimp). Names and notes never say "certified GF", ", gluten-free" or "check the label" themselves; a product that is gluten-free by nature keeps it in its name (e.g., "Gluten-free noodles").
- Reuse an existing id when a recipe needs the same item, so the shopping list merges them.

## Hints

A hint is a short note worked out from a quantity, on a catalogue item (from the total to buy) or on an ingredient (from the amount for the chosen size):
`{text: "singular|plural" with {n}, per: quantity per unit of n, round: "round" | "ceil" | "quarter", min, fractionOnly}`.
Example: `{"per": 75, "round": "round", "min": 1, "text": "about {n} medium"}` turns 300 g of carrots into "about 4 medium".

## Recipes

- `id` (same as the file name), `short` (column name in the plan), `cat` (one name from `categories.json`: the main course, shown on the card and used for sorting), `also?` (other courses the dish fits, names from `categories.json`; the Course filter finds the recipe under each), `cuisine?` (one name from `cuisines.json`), `main` (names from `mains.json`: what the dish is made of, including a meat or fish used in a real amount in any version; empty for sauces, spice mixes and bakes), `col` (column colour), `title`, `native?: {t: name in the original language, r?: romanisation (e.g., pinyin), m?: meaning, lang?: language code, default "zh"}`, `svg` (file in icons/).
- `status`: `["ok", "Tested"]` or `["new", "To test"]`, nothing more: dates and verdicts go in `history`. Diets and times are computed, never typed.
- `base`, `step`, `yu`: default amount, stepper increment, `["unit", "units"]`. Lunch or dinner: 4, 1, people; cake: 1, 0.5, cakes; tray: 1, 0.5, large trays.
- `makes?: {q, u, min}`: for a recipe that another recipe's ingredient links to with `rec`, what `base` of it yields (`q` in `u`: `ml`, `tsp`, `tbsp` or `g`) and the smallest batch worth making, as a fraction of `base` (`min`, up to 1: chili oil cannot be fried for two teaspoons, so 1; a vinegar blend can be stirred in quarters, so 0.25). The tests require it on every recipe linked by `rec`, with a unit that converts to each linking ingredient's unit (spoons and millilitres between them, grams only to grams).
- `source?: {t: title, by?: author or site, url?}`: where the recipe comes from, shown under the intro as "Adapted from ...". The intro says what was changed.
- `intro`, `facts: [[label, value]]`, `ahead: [to prepare in advance]`, `equip: [equipment]`, `scaleNote`, `notes: [{k: type, t: title, d: text}]` (notes for this recipe only, shown with the general notes; tips that do not change the recipe), `history: [[version, date, changes, result]]`, or `null` until the recipe is first cooked (an empty list would show an empty table). Every recipe has all these fields: a missing list stops the page.
- `groups`: ingredient group names, in order.
- `I`: ingredients, `key: {q, u, n: list name, note?, hint?, g: group, t: text in the steps, buy?: [catalogue id, amount in the catalogue unit], opt?: 1, rec?: id of the recipe in this book that makes it}`.
  - `n` starts from the shopping item's name (or one of its alternatives), then the preparation: "White sugar", "Fresh ginger, thin slices". No brand in `n`, unless the recipe is built around one; brands go on the pantry card.
  - In `t`, `#` is the scaled amount and `a|b` is singular|plural.
  - Leave out `buy` for an item already bought under another key (e.g., lemon juice from the lemon).
  - `opt: 1` marks an ingredient that can simply be skipped; it never rules out a diet.
  - `rec` links the ingredient to the recipe that makes it: its row shows "make it: …", and that recipe shows "Used in: …". When the recipe is ticked "Cook today", each such ingredient (unless `opt`) adds an "Also make" line under the card and on the recipe page, with the amount needed. Ticked, the maker joins the shopping list (in place of the ingredient's `buy`, which is the shop-bought fallback) and the cooking plan, finished before the first step that uses it; the batch is "just enough" (the need, rounded up to a quarter of `base` and never below `makes.min`) or "a full batch" (whole `base` amounts), the choice offered only when `makes.min` is below 1. A maker whose own plan lasts a day or more (its total from the step times, never typed) is made ahead: it stays on the shopping list, and "Before you start" says how many days before to start it instead of putting it into today's plan. The page keeps the answers in this browser as `S.sub[maker id]`, `"need"` or `"batch"`.
- `steps`: `{id, t: title, a: hands-on minutes, w: hands-off minutes, wl: label for the wait, dep: [step ids], x: text}`.
  - `x` names every ingredient it uses as `{key}`, so the amount appears in the step.
  - Oven: `pre: 1` with `temp` for preheating (claims the oven), `ov: 1` for steps in the oven, `rel: 1` on the last one (frees the oven).
  - `last: 1` for a step to cook just before serving: the plan puts it at the end. Preparation steps stay unmarked, so they still happen early.

## Versions

Anything that changes amounts, ingredients, steps or times is a version, chosen on the recipe page.

- `opts: [{id, n: question, c: [{id, n: name, d?: one line, svg?: icon file}]}]`. The first choice is the default.
- On an ingredient or a step:
  - `when: {option id: choice id or [choice ids]}` keeps it only in those versions;
  - `by: {option id: {choice id: {fields}}}` replaces those fields in that version (e.g., `q` and `buy`, `x`, `a`, `w`, `dep`).
- On the recipe, `by` does the same for `intro`, `facts`, `ahead`, `equip`, `scaleNote`, `notes`, `source`, `native` and `status` (so an untested version shows "To test").
- A step whose dependency is left out waits for that step's own dependencies.
- Every `{key}` in a step must exist in every version where the step appears; the tests check this.

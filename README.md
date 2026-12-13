# Gluten-free Recipe Book

A small web page for cooking at home: pick recipes, get one combined shopping list, and follow a timed cooking plan that fits the steps of several dishes together. Every recipe is gluten-free, and a Pantry tab lists the ingredients with their gluten status, the brands checked and where to buy them in and around Zurich.

Page: https://laurafontanesi.github.io/gf-recipe-book/

## What is in the repository

| Path | What it holds |
|---|---|
| `site/` | the whole page: plain HTML, CSS and JavaScript, no build step and no outside libraries |
| `site/data/` | one JSON file per recipe, the shopping catalogue, the pantry and the lists the filters use; `book.json` bundles them all with the drawings, and is what the page loads |
| `scripts/build_book.py` | rebuilds `site/data/book.json`; run it after any change to `site/data/` or `site/icons/` |
| `docs/data-format.md` | what each field in the data files means |
| `tests/` | checks on the data, run on every push before the page is published |

## Running it locally

The page loads its data files, so it needs a small local server:

```
python3 -m http.server -d site 8000
```

Then open http://localhost:8000. After changing the data or the drawings: `python3 scripts/build_book.py`, then the tests: `python3 -m unittest discover tests`.

## Sources and licence

Each recipe names the book or website it is adapted from; the original recipes belong to their authors. The code is under the MIT licence (see `LICENSE`).

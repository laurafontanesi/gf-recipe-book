"""Builds site/data/book.json, the one file the page loads instead of the 160 source files.

Run from gf-recipe-book/ after any change to site/data/ or site/icons/:  python3 scripts/build_book.py
The tests fail while the bundle is out of date. The source files stay the only place to edit;
book.json is derived from them and may be overwritten.

The bundle holds exactly what site/js/data.js builds from the source files: the catalogue with
section numbers, the lists the filters use, the note kinds, the pantry cards with their tab, the
recipes in index order, and every drawing in place of its file name. It ends with "built", a hash of
every source file, so that the tests can tell a stale bundle from a current one.
"""
import hashlib
import json
import sys
from pathlib import Path

SITE = Path(__file__).resolve().parent.parent / "site"
DATA = SITE / "data"
OUT = DATA / "book.json"


def load(name):
    return json.loads((DATA / name).read_text(encoding="utf-8"))


def icon(file):
    return (SITE / "icons" / file).read_text(encoding="utf-8")


def source_files():
    """Every file the bundle is built from, in a fixed order."""
    files = [p for p in DATA.rglob("*.json") if p != OUT]
    files += list((SITE / "icons").glob("*.svg"))
    return sorted(files)


def source_hash():
    h = hashlib.sha256()
    for p in source_files():
        h.update(str(p.relative_to(SITE)).encode())
        h.update(p.read_bytes())
    return h.hexdigest()[:16]


def build():
    """The bundle as a dict, built the way site/js/data.js builds the data when there is no bundle."""
    cat = load("catalogue.json")
    notes = load("notes.json")
    pantry = load("pantry/index.json")
    pantry["items"] = [{**card, "p": pt["id"]} for pt in pantry["pantries"] for card in load(f"pantry/{pt['id']}.json")]
    for card in pantry["items"]:
        for kind in card.get("kinds", []):
            if kind.get("svg"):
                kind["svg"] = icon(kind["svg"])
    sections = [s["n"] for s in cat["sections"]]
    recipes = []
    for rid in load("recipes/index.json"):
        r = load(f"recipes/{rid}.json")
        r["svg"] = icon(r["svg"])
        for o in r.get("opts", []):
            for c in o["c"]:
                if c.get("svg"):
                    c["svg"] = icon(c["svg"])
        recipes.append(r)
    return {
        "SECTIONS": sections,
        "SICON": [icon(s["icon"]) for s in cat["sections"]],
        "C": {k: {**v, "s": sections.index(v["s"])} for k, v in cat["items"].items()},
        "DIETS": load("diets.json"),
        "CATEGORIES": load("categories.json"),
        "CUISINES": load("cuisines.json"),
        "MAINS": load("mains.json"),
        "KINDS": {k: {**v, "svg": icon(v["icon"])} for k, v in notes["kinds"].items()},
        "NOTES": notes["notes"],
        "R": recipes,
        "COMBOS": load("combos.json"),
        "PANTRY": pantry,
        "built": source_hash(),
    }


def main():
    book = build()
    OUT.write_text(json.dumps(book, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"{OUT.relative_to(SITE.parent)}: {OUT.stat().st_size // 1024} KB, {len(book['R'])} recipes, "
          f"{len(book['PANTRY']['items'])} pantry cards, built {book['built']}")


if __name__ == "__main__":
    sys.exit(main())

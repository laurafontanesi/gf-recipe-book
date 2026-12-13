"""Checks that site/data/book.json, the bundle the page loads, is up to date with the source files.

Run from the recipes folder:  python3 -m unittest discover tests
If a test here fails, run  python3 scripts/build_book.py  and commit the new bundle.
"""
import json
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
import build_book  # noqa: E402

BUNDLE = ROOT / "site" / "data" / "book.json"


class Bundle(unittest.TestCase):
    def test_bundle_exists(self):
        self.assertTrue(BUNDLE.exists(), "site/data/book.json is missing: run scripts/build_book.py")

    def test_bundle_is_up_to_date(self):
        """The hash stored in the bundle equals the hash of the source files now."""
        built = json.loads(BUNDLE.read_text(encoding="utf-8"))["built"]
        self.assertEqual(built, build_book.source_hash(), "site/data/book.json is stale: run scripts/build_book.py")

    def test_bundle_equals_a_fresh_build(self):
        """The bundle's content is what the build script produces from the source files now."""
        stored = json.loads(BUNDLE.read_text(encoding="utf-8"))
        fresh = build_book.build()
        self.assertEqual(sorted(stored), sorted(fresh), "the bundle's keys differ from a fresh build")
        for key in fresh:
            self.assertEqual(stored[key], fresh[key], f"{key} differs from a fresh build: run scripts/build_book.py")

    def test_bundle_holds_every_recipe_card_and_drawing(self):
        """No drawing file name is left in the bundle: every svg field holds the drawing itself."""
        book = json.loads(BUNDLE.read_text(encoding="utf-8"))
        index = json.loads((ROOT / "site" / "data" / "recipes" / "index.json").read_text(encoding="utf-8"))
        self.assertEqual([r["id"] for r in book["R"]], index)
        drawings = [r["svg"] for r in book["R"]] + book["SICON"] + [k["svg"] for k in book["KINDS"].values()]
        drawings += [c["svg"] for r in book["R"] for o in r.get("opts", []) for c in o["c"] if "svg" in c]
        drawings += [k["svg"] for p in book["PANTRY"]["items"] for k in p.get("kinds", []) if "svg" in k]
        for d in drawings:
            self.assertTrue(d.lstrip().startswith("<svg"), d[:60])


if __name__ == "__main__":
    unittest.main()

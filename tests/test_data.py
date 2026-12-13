"""Checks on the recipe data in site/data and site/icons.

Run from the recipes folder:  python3 -m unittest discover tests
Every test is run on every version of every recipe (all combinations of its choices).
"""
import itertools
import json
import re
import unittest
from pathlib import Path

SITE = Path(__file__).resolve().parent.parent / "site"
DATA = SITE / "data"


def load(name):
    return json.loads((DATA / name).read_text(encoding="utf-8"))


def load_pantry():
    """The pantry as the page reads it: pantry/index.json, plus the cards of each tab's file, each given its pantry id p."""
    P = load("pantry/index.json")
    P["items"] = [{**card, "p": pt["id"]} for pt in P["pantries"] for card in load(f"pantry/{pt['id']}.json")]
    return P


CATALOGUE = load("catalogue.json")
CUISINES = load("cuisines.json")
CATEGORIES = load("categories.json")
MAINS = load("mains.json")
SECTIONS = [s["n"] for s in CATALOGUE["sections"]]
ITEMS = CATALOGUE["items"]
DIETS = load("diets.json")
NOTES_FILE = load("notes.json")
KINDS = NOTES_FILE["kinds"]
NOTES = NOTES_FILE["notes"]
COMBOS = load("combos.json")
RECIPE_IDS = load("recipes/index.json")
RECIPES = {rid: load(f"recipes/{rid}.json") for rid in RECIPE_IDS}
UNITS = {"g", "ml", "tsp", "tbsp", "", "bag", "bar"}


def fits(x, version):
    """True if an ingredient or step belongs to this version (its 'when' matches)."""
    return all(version[o] in (c if isinstance(c, list) else [c]) for o, c in x.get("when", {}).items())


def pick(x, version):
    """The ingredient or step as it is in this version (its 'by' replacements applied)."""
    y = dict(x)
    for o, m in x.get("by", {}).items():
        y.update(m.get(version[o], {}))
    return y


def versions(r):
    """Every combination of the recipe's choices, as {option id: choice id}."""
    opts = r.get("opts", [])
    for combo in itertools.product(*[[c["id"] for c in o["c"]] for o in opts]):
        yield dict(zip([o["id"] for o in opts], combo))


def resolved(r, version):
    """Ingredients and steps of one version, as the page builds them."""
    ingredients = {k: pick(x, version) for k, x in r["I"].items() if fits(x, version)}
    steps = [pick(s, version) for s in r["steps"] if fits(s, version)]
    return ingredients, steps


def texts(x):
    """Every piece of text in a recipe, except ids, file names and colours."""
    skip = {"id", "svg", "col", "u", "g", "buy", "dep", "when", "cat", "short", "wl", "source"}  # source: titles as published
    if isinstance(x, str):
        yield x
    elif isinstance(x, list):
        for v in x:
            yield from texts(v)
    elif isinstance(x, dict):
        for k, v in x.items():
            if k not in skip:
                yield from texts(v)


class Catalogue(unittest.TestCase):
    def test_items_have_a_known_section_and_unit(self):
        for iid, item in ITEMS.items():
            self.assertIn(item["s"], SECTIONS, iid)
            self.assertIn(item["u"], UNITS, iid)

    def test_section_icons_exist(self):
        for s in CATALOGUE["sections"]:
            self.assertTrue((SITE / "icons" / s["icon"]).exists(), s["icon"])

    def test_diet_flags_are_known(self):
        flags = {f for d in DIETS for f in d["no"]} | {"soy"}
        for iid, item in ITEMS.items():
            for f in item.get("has", []) + item.get("may", []):
                self.assertIn(f, flags, f"{iid}: {f}")

    def test_no_item_contains_gluten(self):
        """Every recipe is gluten-free: no catalogue item may carry the gluten flag, not even as "may contain"."""
        for iid, item in ITEMS.items():
            self.assertNotIn("gluten", item.get("has", []) + item.get("may", []), iid)

    def test_check_the_label_is_a_badge_not_part_of_a_name(self):
        """Gluten advice is a badge (catalogue field gluten: "cert" or "check"), never words in a name, so names stay short."""
        for k, it in ITEMS.items():
            self.assertIn(it.get("gluten", "check"), {"check", "cert"}, k)
            for words_ in ("check the label", "certified GF", ", gluten-free"):
                self.assertNotIn(words_, it["n"], k)
        for rid, r in RECIPES.items():
            for version in versions(r):
                ingredients, _ = resolved(r, version)
                for key, x in ingredients.items():
                    for words_ in ("check the label", "certified GF", ", gluten-free"):
                        self.assertNotIn(words_, (x.get("n") or "") + (x.get("note") or ""), f"{rid}, {key}")

    def test_notes_have_a_known_type_a_title_and_a_text(self):
        for k in KINDS.values():
            self.assertTrue((SITE / "icons" / k["icon"]).exists(), k["icon"])
        for where, n in [("notes.json", n) for n in NOTES] + [(rid, n) for rid, r in RECIPES.items() for n in r["notes"]]:
            self.assertIn(n.get("k"), KINDS, where)
            self.assertTrue(n.get("t") and n.get("d"), where)
        for n in NOTES:
            for cat in n.get("cats", []):
                self.assertIn(cat, CATEGORIES, n["t"])

    def test_notes_and_combos_point_to_real_things(self):
        for n in NOTES:
            for iid in n.get("ing", []):
                self.assertIn(iid, ITEMS, n["t"])
        for c in COMBOS:
            for rid in c["ids"]:
                self.assertIn(rid, RECIPES)


class Recipes(unittest.TestCase):
    def test_index_lists_every_recipe_file(self):
        files = {p.stem for p in (DATA / "recipes").glob("*.json")} - {"index"}
        self.assertEqual(files, set(RECIPE_IDS))

    def test_ids_match_file_names_and_icons_exist(self):
        for rid, r in RECIPES.items():
            self.assertEqual(r["id"], rid)
            self.assertTrue((SITE / "icons" / r["svg"]).exists(), r["svg"])
            for o in r.get("opts", []):
                for c in o["c"]:
                    if "svg" in c:
                        self.assertTrue((SITE / "icons" / c["svg"]).exists(), c["svg"])

    def test_categories_and_cuisines_come_from_their_lists(self):
        for rid, r in RECIPES.items():
            self.assertIn(r["cat"], CATEGORIES, rid)
            also = r.get("also", [])
            self.assertIsInstance(also, list, rid)
            for c in also:
                self.assertIn(c, CATEGORIES, rid)
            self.assertNotIn(r["cat"], also, f"{rid}: the main course is repeated in also")
            self.assertEqual(len(also), len(set(also)), f"{rid}: a course is listed twice in also")
            if "cuisine" in r:
                self.assertIn(r["cuisine"], CUISINES, rid)

    def test_main_ingredients_come_from_their_list(self):
        """Each main ingredient is on the filter's list, once; sauces, spice mixes and bakes may have none."""
        for rid, r in RECIPES.items():
            for m in r["main"]:
                self.assertIn(m, MAINS, rid)
            self.assertEqual(len(r["main"]), len(set(r["main"])), rid)

    def test_original_names_have_a_name_and_a_meaning(self):
        for rid, r in RECIPES.items():
            if "native" in r:
                self.assertTrue(r["native"].get("t") and r["native"].get("m"), rid)

    def test_sources_have_a_title_and_a_web_link(self):
        for rid, r in RECIPES.items():
            if "source" in r:
                self.assertTrue(r["source"].get("t"), rid)
                url = r["source"].get("url", "https://")
                self.assertTrue(url.startswith("https://"), f"{rid}: {url}")

    def test_pantry_cards_point_to_real_items_and_recipes(self):
        """Each pantry card has a known pantry, section and gluten status, only the known fields, real shopping items,
        recipes and drawings, no gluten line repeating its own badge, and https links."""
        P = load_pantry()
        ids = [p["id"] for p in P["items"]]
        self.assertEqual(len(ids), len(set(ids)), "pantry ids must be unique")
        allowed = {"id", "p", "s", "n", "native", "rec", "guide", "what", "kinds", "how", "keep", "look", "gn", "gtext", "sub", "brands", "note", "c"}
        for p in P["items"]:
            self.assertLessEqual(set(p), allowed, f"{p['id']}: unknown field")
            self.assertTrue(p["what"], p["id"])
            self.assertIn(p["s"], P["sections"], p["id"])
            self.assertIn(p["p"], [t["id"] for t in P["pantries"]], p["id"])
            self.assertIn(p["gn"], P["general"], p["id"])
            if "sub" in p:
                self.assertEqual(p["gn"], "contains", f"{p['id']}: a substitute only for what usually contains gluten")
            for c in p["c"]:
                self.assertIn(c, ITEMS, p["id"])
            if "rec" in p:
                self.assertIn(p["rec"], RECIPES, p["id"])
            for k in p.get("kinds", []):
                self.assertTrue(k["n"] and k["native"]["t"] and k["tag"] and k["d"], p["id"])
                self.assertTrue((SITE / "icons" / k["svg"]).exists(), f"{p['id']}: {k['svg']}")
            links = [p["guide"]] if "guide" in p else []
            label = P["general"][p["gn"]]["t"].lower()
            self.assertNotIn(label, p.get("gtext", "").lower(), f"{p['id']}: the gluten line repeats its badge")
            for b in p.get("brands", []):
                self.assertIn(b["gf"], P["brand"], p["id"])
                links += b.get("shops", [])
                label = P["brand"][b["gf"]]["t"].lower()
                self.assertNotIn(label, b.get("why", "").lower(), f"{p['id']}: a brand line repeats its badge")
            for link in links:
                self.assertTrue(link.get("url", "https://").startswith("https://"), p["id"])

    def test_recipe_links_point_to_real_recipes(self):
        """An ingredient's rec names another recipe of the book."""
        for rid, r in RECIPES.items():
            for key, it in r["I"].items():
                if "rec" in it:
                    self.assertIn(it["rec"], RECIPES, f"{rid}: {key}")
                    self.assertNotEqual(it["rec"], rid, f"{rid}: {key} links to itself")

    def test_makers_say_what_they_make(self):
        """A recipe that another recipe's ingredient links to (rec) has makes: {q, u, min}, so the page can offer to
        make it in the right batch. q is positive, u is ml, tsp, tbsp or g, and min is a fraction of the base up to 1.
        Every linking ingredient's unit converts to the maker's: spoons and millilitres between them, grams only to grams."""
        spoons = {"ml", "tsp", "tbsp"}
        for rid, r in RECIPES.items():
            for key, it in r["I"].items():
                if "rec" not in it:
                    continue
                maker = RECIPES[it["rec"]]
                self.assertIn("makes", maker, f"{it['rec']} is made for {rid} but has no 'makes'")
                m = maker["makes"]
                self.assertGreater(m["q"], 0, it["rec"])
                self.assertIn(m["u"], spoons | {"g"}, it["rec"])
                self.assertTrue(0 < m["min"] <= 1, f"{it['rec']}: min must be a fraction of the base, up to 1")
                same = it["u"] == m["u"] or (it["u"] in spoons and m["u"] in spoons)
                self.assertTrue(same, f"{rid}, {key}: {it['u']} does not convert to {it['rec']}'s {m['u']}")

    def test_versions_refer_to_real_options_and_choices(self):
        for rid, r in RECIPES.items():
            choices = {o["id"]: {c["id"] for c in o["c"]} for o in r.get("opts", [])}
            for o in r.get("opts", []):
                self.assertGreaterEqual(len(o["c"]), 2, f"{rid}: {o['id']} needs two choices")
            for x in list(r["I"].values()) + r["steps"] + [{"by": r.get("by", {})}]:
                for o, c in x.get("when", {}).items():
                    self.assertIn(o, choices, rid)
                    for cid in c if isinstance(c, list) else [c]:
                        self.assertIn(cid, choices[o], f"{rid}: {o}={cid}")
                for o, m in x.get("by", {}).items():
                    self.assertIn(o, choices, rid)
                    for cid in m:
                        self.assertIn(cid, choices[o], f"{rid}: {o}={cid}")

    def test_every_version_is_complete(self):
        """Ingredients map to the catalogue and to a group; every {placeholder} exists; steps have times."""
        for rid, r in RECIPES.items():
            for v in versions(r):
                where = f"{rid} {v}"
                ingredients, steps = resolved(r, v)
                for key, it in ingredients.items():
                    self.assertIn(it["u"], UNITS, f"{where}: {key}")
                    if "n" in it:
                        self.assertIn(it["g"], r["groups"], f"{where}: {key}")
                    if "buy" in it:
                        self.assertIn(it["buy"][0], ITEMS, f"{where}: {key}")
                for s in steps:
                    for key in re.findall(r"\{(\w+)\}", s["x"]):
                        self.assertTrue(key in ingredients, f"{where}: step {s['id']} uses {{{key}}}, which is not an ingredient")
                    self.assertGreater(s["a"] + s["w"], 0, f"{where}: step {s['id']} has no time")

    def test_dependencies_exist_and_serve_last_steps_come_last(self):
        """A step marked last never uses the oven, and no ordinary step waits for it."""
        for rid, r in RECIPES.items():
            ids = {s["id"] for s in r["steps"]}
            for v in versions(r):
                _, steps = resolved(r, v)
                last = {s["id"] for s in steps if s.get("last")}
                for s in steps:
                    for d in s.get("dep", []):
                        self.assertIn(d, ids, f"{rid}: step {s['id']}")
                        if d in last:
                            self.assertTrue(s.get("last"), f"{rid}: {s['id']} waits for a serve-last step")
                    if s.get("last"):
                        self.assertFalse(s.get("ov") or s.get("pre"), f"{rid}: {s['id']}")


class Writing(unittest.TestCase):
    """Recipe text: no em dashes and no contractions."""

    def test_no_em_dashes_or_contractions(self):
        contraction = re.compile(r"\b\w+(n't|'re|'ve|'ll|'d|'m)\b|\b(it|that|there|what)'s\b", re.I)
        for rid, r in RECIPES.items():
            for t in texts(r):
                self.assertNotIn("—", t, rid)
                self.assertIsNone(contraction.search(t), f"{rid}: {t[:60]}")


if __name__ == "__main__":
    unittest.main()


PANTRY = load_pantry()


def pantry_for(x):
    """The pantry card an ingredient opens, as site/js/pantry.js finds it: the card of the recipe that makes it,
    else the card of its shopping item."""
    return (next((p for p in PANTRY["items"] if x.get("rec") and p.get("rec") == x["rec"]), None)
            or next((p for p in PANTRY["items"] if x.get("buy") and x["buy"][0] in p["c"]), None))


def words(s):
    """The words of a name, lower case and singular, so that 'Bay leaves' and 'bay leaf' match."""
    out = set()
    for w in re.findall(r"[a-z][a-z\-]*", s.lower()):
        w = {"leaves": "leaf"}.get(w, w)
        if len(w) > 3 and w.endswith("s") and not w.endswith("ss"):
            w = w[:-1]
        if w.endswith("ie"):
            w = w[:-1]
        out.add(w)
    return out


def name_parts(name):
    """The ways a name can be said: each piece between commas, 'or' and brackets ('Dry sherry (fino or
    medium-dry)' gives 'Dry sherry', 'fino' and 'medium-dry')."""
    return [p for p in re.split(r",|\(|\)| or ", name) if p.strip()]


# Ingredient names that legitimately differ from their shopping item's name, with the reason
OTHER_NAMES = {
    "garlic": {"Garlic"},  # measured by the spoon once crushed or chopped, not counted in cloves
}


class Consistency(unittest.TestCase):
    REQUIRED = {"id": str, "short": str, "cat": str, "col": str, "title": str, "main": list, "status": list, "base": (int, float),
                "step": (int, float), "yu": list, "intro": str, "facts": list, "ahead": list, "equip": list,
                "groups": list, "I": dict, "scaleNote": str, "steps": list, "notes": list, "history": (list, type(None)), "svg": str}  # history: null until first cooked

    def test_every_recipe_has_the_fields_the_page_needs(self):
        """A missing list (such as 'ahead') stops the page; an empty one is fine."""
        for rid, r in RECIPES.items():
            for field, kind in self.REQUIRED.items():
                self.assertIn(field, r, f"{rid}: no '{field}'")
                self.assertIsInstance(r[field], kind, f"{rid}: '{field}' has the wrong type")
            for key, x in r["I"].items():
                for field in ("q", "u", "t"):
                    self.assertIn(field, x, f"{rid}, {key}: no '{field}'")
                if "g" in x:  # listed ingredients need a name and a known group
                    self.assertTrue(x.get("n"), f"{rid}, {key}: no name")
                    self.assertIn(x["g"], r["groups"], f"{rid}, {key}: unknown group")
            for s in r["steps"]:
                for field in ("id", "t", "a", "w", "x"):
                    self.assertIn(field, s, f"{rid}, {s.get('id')}: no '{field}'")

    def test_each_shopping_item_is_on_one_pantry_card_at_most(self):
        seen = {}
        for p in PANTRY["items"]:
            for c in p["c"]:
                self.assertNotIn(c, seen, f"{c} is on {seen.get(c)} and {p['id']}")
                seen[c] = p["id"]

    def test_ingredients_open_the_pantry_card_of_what_they_are(self):
        """An ingredient made at home opens the card of that recipe's item; any other ingredient shares a word with
        its card (its name, kinds, substitute, or the names of the shopping items the card stands for)."""
        for rid, r in RECIPES.items():
            for version in versions(r):
                for key, x in resolved(r, version)[0].items():
                    p = pantry_for(x)
                    if not p or not x.get("n"):
                        continue
                    if x.get("rec") and any(c.get("rec") == x["rec"] for c in PANTRY["items"]):
                        self.assertEqual(p.get("rec"), x["rec"], f"{rid}, {key}")
                        continue
                    card = " ".join([p["n"], p.get("sub", "")] + [k["n"] for k in p.get("kinds", [])]
                                    + [ITEMS[c]["n"] for c in p["c"]])
                    self.assertTrue(words(x["n"]) & words(card), f"{rid}, {key}: '{x['n']}' opens '{p['n']}'")

    def test_ingredient_names_start_from_their_shopping_item(self):
        """One name per thing: an ingredient is called by its shopping item's name (or one of the item's
        alternatives), then its preparation, so 'Sugar' and 'White sugar' cannot both stand for white sugar.
        Ingredients made at home are exempt: what they buy is only a fallback."""
        for rid, r in RECIPES.items():
            for version in versions(r):
                for key, x in resolved(r, version)[0].items():
                    if not x.get("buy") or not x.get("n") or x.get("rec"):
                        continue
                    iid = x["buy"][0]
                    names = name_parts(ITEMS[iid]["n"]) + list(OTHER_NAMES.get(iid, ()))
                    self.assertTrue(any(words(n) <= words(x["n"]) for n in names),
                                    f"{rid}, {key}: '{x['n']}' for '{ITEMS[iid]['n']}'")

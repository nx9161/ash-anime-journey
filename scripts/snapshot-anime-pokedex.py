"""Refresh the fan campaign's checked-in PokéAPI snapshot; never runs on site builds."""
import argparse
import base64
from concurrent.futures import ThreadPoolExecutor
import json
from pathlib import Path
import re
import subprocess

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "src" / "anime"
BASE = "https://pokeapi.co/api/v2"


def read_resource(url, cache):
    match = re.fullmatch(r"https://pokeapi.co/api/v2/(pokemon|move|type)/([a-z0-9-]+)/", url)
    if not match:
        raise ValueError(f"Unexpected PokéAPI URL: {url!r}")
    path = cache / ("_".join(match.groups()) + ".json")
    if not path.exists():
        data = subprocess.check_output(["curl", "-fLsS", "--retry", "2", "--retry-delay", "1", "--max-time", "24", url])
        json.loads(data)
        path.write_bytes(data)
    return json.loads(path.read_text())


def label(name):
    return name.replace("-", " ").title().replace("Pokemon", "Pokémon")


def sprite_png(obj, cache):
    link = obj["sprites"]["front_default"]
    if not link:
        return None
    match = re.fullmatch(r"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/(\d+).png", link)
    if not match:
        raise ValueError(f"Unexpected sprite URL: {link!r}")
    path = cache / ("sprite_" + match[1] + ".png")
    if not path.exists():
        raw = subprocess.check_output(["curl", "-fLsS", "--max-time", "15", "--retry", "2", link])
        if len(raw) > 10000 or not raw.startswith(b"\x89PNG\r\n\x1a\n"):
            raise ValueError(f"Unexpected sprite contents: {link}")
        path.write_bytes(raw)
    return base64.b64encode(path.read_bytes()).decode("ascii")


def project_pokemon(obj, cache):
    return {
        "id": obj["id"],
        "name": label(obj["name"]),
        "sprite": sprite_png(obj, cache),
        "types": [t["type"]["name"] for t in obj["types"]],
        "abilities": [a["ability"]["name"] for a in obj["abilities"]],
        "stats": {s["stat"]["name"]: s["base_stat"] for s in obj["stats"]},
    }


def project_move(obj):
    en = next((n["name"] for n in obj["names"] if n["language"]["name"] == "en"), label(obj["name"]))
    return {"name": en, "power": obj["power"], "accuracy": obj["accuracy"], "pp": obj["pp"],
            "priority": obj["priority"],  "class": obj["damage_class"]["name"], "type": obj["type"]["name"]}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--cache", type=Path, default=ROOT / ".cache-anime-pokeapi")
    args = ap.parse_args()
    args.cache.mkdir(parents=True, exist_ok=True)
    chapters = json.loads((DATA / "chapters.json").read_text())
    species = sorted({chapter[key] for chapter in chapters for key in ("lead", "foe") if chapter[key]})
    moves = sorted({move for c in chapters for move in c["moves"] + c.get("foeMoves", [])})
    types = "normal fighting flying poison ground rock bug ghost steel fire water grass electric psychic ice dragon dark fairy".split()
    def read_family(pool, kind, values, proj):
        return dict(zip(values, pool.map(lambda x: proj(read_resource(f"{BASE}/{kind}/{x}/", args.cache)), values)))
    with ThreadPoolExecutor(max_workers=6) as pool:
        mons = read_family(pool, "pokemon", species, lambda obj: project_pokemon(obj, args.cache))
        attacks = read_family(pool, "move", moves, project_move)
        chart = read_family(pool, "type", types, lambda obj: {
            key: [row["name"] for row in obj["damage_relations"][key]]
            for key in ("double_damage_to", "half_damage_to", "no_damage_to")
        })
    sheet = {"source": BASE, "pokemon": mons, "moves": attacks, "types": chart}
    (DATA / "pokedex.json").write_text(json.dumps(sheet, separators=(",", ":"), ensure_ascii=False) + "\n")
    print(f"Cached {len(mons)} Pokémon, {len(attacks)} moves and {len(chart)} types")


if __name__ == "__main__":
    main()

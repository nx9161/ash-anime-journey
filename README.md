# Ash’s Anime Journey
Unofficial fan prototype. This is not part of Kian’s Journey and does not read or write its save.

Open index.html in a browser. On iPhone, if the ChatGPT attachment preview only shows text or a blank page, download the file and open it in a desktop browser. The prototype contains 27 chapters covering major events in all 25 seasons plus the epilogue; it is not a transcription or an episode-by-episode recreation.

### Contents and rebuild
- src/anime/chapters.json — original retellings, mapped to episode codes, locations, forms, scene moves, and documented ability moments.
- src/anime/pokedex.json — offline snapshot of community PokéAPI stats, typings, abilities, moves and sprites. Sprites are game references from the PokéAPI sprites repository, not anime frames.
- src/anime/campaign.mjs and campaign.css — stand-alone game UI and compact practice battle engine.
- node scripts/build-campaign.mjs — validate all scene IDs and rebuild the portable HTML.
- python scripts/snapshot-anime-pokedex.py --cache /tmp/ash-poke-cache — refresh PokéAPI resources from their documented endpoints; caches each response locally.

Episode links in the game point to the matching Bulbapedia entries; the overall season order follows Pokémon’s English-language TV catalog. The playable battles use simplified game mechanics and the cached PokéAPI type chart, not a simulation of every anime rule. The story outcome remains fixed even if practice ends differently. Noncombat events are story scenes. No official scripts, dialogue tracks, music, or anime footage are included. Pokémon characters, names and sprites belong to their respective rights holders. This is an unofficial fan prototype, not an official release.

[Play online](https://nx9161.github.io/ash-anime-journey/) once GitHub Pages has deployed the repository.

# Sinnoh: Twinleaf to Oreburgh

[Play the opening](https://nx9161.github.io/ash-anime-journey/)

An unofficial, mobile-friendly browser RPG based on **Pokémon Diamond (Nintendo DS)**. This build follows the opening through the **Coal Badge**, with original maps and interface. It is not a ROM, an emulator, or the complete Diamond campaign.

Walk around Twinleaf Town, select Turtwig, Chimchar or Piplup at Lake Verity, meet Rowan, and explore the tall grass and underground routes. Catch wild Pokémon, train and evolve your party, battle Barry, and challenge Roark's Geodude, Onix and Cranidos. Includes Pokémon Centers, marts, a Pokédex, local saves, and touch controls. On keyboard: arrows/WASD move, Z interacts, X goes back, Enter opens the menu.

- `diamond-src/` contains the original world layout, game engine, interface, and cached community battle data.
- Rebuild: `cd diamond-src && python build.py && cp index.html ../index.html`
- Refresh the data separately: `cd diamond-src && python snapshot.py`. Site builds never depend on the API being up.
- [Diamond & Pearl route reference](https://bulbapedia.bulbagarden.net/wiki/Walkthrough:Pok%C3%A9mon_Diamond_and_Pearl) · [PokéAPI](https://pokeapi.co/v2/) for community species, moves, types and sprites. Pokémon characters and sprites belong to their respective rights holders.
- The earlier [Ash and Pikachu anime prototype](https://nx9161.github.io/ash-anime-journey/anime/) is preserved. Its source remains in `src/anime/`. Kian’s Journey is a separate project and is not changed by this build.

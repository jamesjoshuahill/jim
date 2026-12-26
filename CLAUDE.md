# oliver

Read [docs/DESIGN.md](docs/DESIGN.md) first: what the user asked for, the decisions and the later phases. Update it when a decision changes.

- Game rules go in `src/sim`, which must not import Phaser. Drawing and input go in `src/scenes` and `src/art`.
- Draw art in code; do not add asset files.
- Keep names and story original, and the tone cheeky and suitable for children.
- Before you finish, run `npm test` and `npm run build` (which also typechecks).
- `npm run dev` serves on port 5173. In dev, `window.oliver` is the running game, for checks from a browser console.

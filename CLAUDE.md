# Oliver

Read [docs/DESIGN.md](docs/DESIGN.md) before changing anything. It has what the user asked for, the decisions the user made, the decisions agents made, how the level works, and the later phases. When the user decides something new, record it there in the same commit.

- Game rules go in `src/sim`, which must not import Phaser. Drawing and input go in `src/scenes` and `src/art`.
- Draw art in code; do not add asset files.
- Keep names and story original, and the tone cheeky and suitable for children.
- Do not merge into main until the user has played the game and says they are happy.
- Before you finish, run `npm test` and `npm run build` (which also typechecks).
- `npm run dev` serves on port 5173. In dev, `window.oliver` is the running game, for checks from a browser console.

# Jim

Read [docs/DESIGN.md](docs/DESIGN.md) before changing anything. It has what the user asked for, the decisions about the whole game, the rules the levels share, and the later phases. Before changing a level, read its file in [docs/levels](docs/levels) too.

When the user decides something new, record it in the same commit: in the level's file if it is about one level, otherwise in DESIGN.md. Keep the user's decisions apart from the agents'. Give reasons there, not numbers that are already in the code. A new level gets a file of its own.

- Game rules go in `src/sim`, which must not import Phaser. Drawing and input go in `src/scenes` and `src/art`.
- Draw art in code; do not add asset files.
- Keep names and story original, and the tone cheeky and suitable for children.
- Do not merge into main until the user has played the game and says they are happy.
- Before you finish, run `npm test` and `npm run build` (which also typechecks).
- `npm run dev` serves on port 5173. In dev, `window.jim` is the running game, for checks from a browser console.

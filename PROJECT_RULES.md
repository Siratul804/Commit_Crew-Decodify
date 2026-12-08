# Project Rules — Decodify: Gopal Bhar, The Royal Trouble

Read this file first in every future task on this repository. These rules
come from the project owner and stand until they say otherwise.

## Identity

- The game's technical name stays **Decodify** everywhere the hackathon
  rules require it (title screen `<title>`, `package.json`, `README.md`
  heading, `src/scenes/BootScene.ts`).
- In-world branding/subtitle: **Gopal Bhar: The Royal Trouble**.
- Setting: the fictional Bengali royal court of **Raja Krishnachandra**.

## Characters

- **Gopal Bhar** — the only playable character. Short, round, cheerful,
  mischievous. Yellow outfit, red scarf/sash, black hair tied back. Drawn in
  `src/core/textures.ts` (`drawHero`). Do not add a character-select screen.
- **Montri** — main villain, NOT playable. Tall turquoise turban, red
  feather, green jewel, long narrow face, thin curled moustache, blue
  outfit, cyan sash, green pendant. Slim, cunning, arrogant. Drawn as
  `drawMontri` (`TEX.montri`). Appears as an NPC who taunts Gopal and sends
  guards after him (currently voiced in level 1-2).
- **Raja Krishnachandra** — supporting character, royal robes + crown,
  moustached, alternately amused and annoyed by Gopal. Drawn as `drawRaja`
  (`TEX.raja`). Currently appears as an NPC in level 1-1.
- **Palace Guards** — the patrol enemy (reskinned `Walker` / `drawPalaceGuard`,
  texture key `TEX.walker`). Spear, blue-grey uniform, gold sash.

## Exact level list (do not rename or reorder)

1. **1-1 — Gopal Enters the Court** (existing, playable). Learn to run,
   jump, collect coins, and explore the royal court.
2. **1-2 — The King's Trouble** (existing, playable). Dodge palace guards
   and overcome the king's ridiculous obstacles.
3. **1-3 — Gopal's Fishy Business** (card only, no gameplay yet). Get the
   king his favourite fish while avoiding angry fish sellers. Preview:
   Bengali fish market.
4. **1-4 — Gopal vs. The Ghost** (card only, no gameplay yet). Escape a
   spooky palace full of ghosts and unexpected traps. Preview: haunted
   palace at night.
5. **1-5 — Gopal's Greatest Trick** (playable finale). Outsmart the king's
   guards, confront Montri, and reach the throne. Background: grand throne hall.

`src/scenes/LevelSelectScene.ts` renders 1-1/1-2 from the real `WORLDS` data
(playable) and 1-3/1-4/1-5 from a local `UPCOMING_LEVELS` preview array
(always locked, "coming soon", no `LevelDef`/map/physics behind them).

## Visual style and palette

Retro pixel art, generated procedurally on canvas (no external image
assets) — consistent with the existing starter's approach in
`src/core/textures.ts`. Bengali palace identity: terracotta, maroon,
mustard-gold, cream.

- Terracotta: `#b5522e` / `#8a4a2e`
- Maroon: `#7a2130` / `#5c1a26`
- Mustard-gold: `#e8b33d` / `#f4c94f`
- Cream: `#f6e9cf` / `#fff3dc`
- Montri accent (turban/sash): turquoise `#28d7d1` / `#2ec4c6`

Backgrounds (`src/core/background.ts`) are palace-dome silhouettes, not
illustrated scenes — never replace a background with a whole reference
image pasted in as one texture.

## Existing gameplay constraints

- Levels 1-1 and 1-2 keep their existing maps, physics, and mechanics.
  Retheme art and NPC dialogue only; do not redesign their layouts.
- No new gameplay mechanics were introduced in the Royal Trouble reskin
  task. Any future mechanic needs the owner's go-ahead first.
- Preserve every existing keyboard/touch control.
- Preserve the `U` key on Level Select (`SaveManager.unlockAll`) — judges
  rely on it. It must keep unlocking only the real, playable levels.
- Keep `npm run check` green (identity check, secret scan, validate,
  typecheck, test, build).

## Do not add without explicit permission

- A character-select screen.
- Sound effects (music is owner-approved; see the update below).
- Gameplay, maps, physics, or level JSON for 1-4.
- Any mechanic beyond what already exists in the starter.

## Where things live

- Player art/animation: `src/core/textures.ts` (`drawHero`), spec in
  `src/content/player.ts`.
- Villain/king/guard art: `src/core/textures.ts` (`drawMontri`, `drawRaja`,
  `drawPalaceGuard`).
- Themes/colours: `src/config/theme.ts` (`meadow` = Royal Court / 1-1,
  `dusk` = Palace Interior / 1-2, `cave` reserved for the Fish Market / 1-3).
- Title screen + menu + settings overlay: `src/scenes/BootScene.ts`
  (`TitleScene`).
- Level select cards (real + preview): `src/scenes/LevelSelectScene.ts`.
- Buttons: `src/ui/Button.ts` (maroon/gold palette, shared by every scene
  that uses `Button`).

## Update — Level 1-3 implemented (owner-approved)

- 1-3 *Gopal's Fishy Business* is now a real level (`src/levels/world1/1-3.json`,
  theme `cave`). 1-4 remains a UI card only.
- 1-5 *Gopal's Greatest Trick* is now a real final level (`src/levels/world1/1-5.json`,
  theme `dusk`). Background: `public/assets/backgrounds/throne.png`. Completing it
  shows the game-complete victory screen.
- New entities: `enemy.fishseller` (`FishSeller`, `public/assets/seller.png`) and
  `item.hilsa` (`Hilsa`, the level objective). Levels may set `objective`
  in JSON; the exit stays closed until a pickup is collected when pickups exist.
- Painted backgrounds live in `public/assets/backgrounds/` (court, market,
  haunted, throne); `BG_KEY` in `src/core/background.ts` maps level ids to them.
  1-2 temporarily reuses the court art (tinted) until its art arrives.

## Update — Music added (owner-approved)

- The title and level select use `audio/home page.mp3`; gameplay uses
  `audio/for all levels.mp3`.
- Mute and volume controls are available on the title, level select, and
  gameplay HUD. Settings persist between sessions.

## Update — owner approvals (double jump, advisor, sound)

The owner approved these; they are no longer "needs permission":
- **Double jump**: one air jump (~85% strength), refilled on landing, stomp,
  spring (`src/entities/DoubleJumpPlayer.ts`).
- **AI advisor রাজ-পণ্ডিত** (H or HUD face): `src/ai/advisor.ts` +
  `src/scenes/AdvisorScene.ts`. Offline-first: no requests unless
  `VITE_AI_BASE_URL` is set; authored Bangla fallback lines for every level.
- **Sound effects**: synthesised Web Audio (`src/systems/Sfx.ts`), silenced by
  mute (M / HUD speaker icon). Music was added by teammates.

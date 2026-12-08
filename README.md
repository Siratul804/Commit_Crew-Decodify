# Decodify: Gopal Bhar — The Royal Trouble

**Game title:** Commit_Crew-Decodify  
**Team code:** DD-2026-10BEAE7F  
**Live game:** [Play Decodify](https://commit-crew-decodify.vercel.app/)  
**Presentation video:** _Add the video link when available_

## Summary

**Decodify: Gopal Bhar – The Royal Trouble** is a 2D pixel-art platformer
inspired by the Bengali folk character Gopal Bhar. Play as Gopal and explore
five levels in a Bengali royal kingdom, facing palace guards, angry fish
sellers, ghosts, traps, and other obstacles.

The game combines Bengali-inspired storytelling, custom pixel-art characters
and environments, level progression, collectibles, scoring, lives, audio, and
visual feedback. The royal advisor (রাজ-পণ্ডিত) can provide funny,
context-aware Bangla conversations and helpful hints.

## System design

The game uses Phaser scenes to coordinate input, gameplay, menus, and the HUD.
Level layouts and objectives are data-driven, while progress and audio
preferences are saved in the browser. The advisor uses live AI when configured
and authored Bangla responses as an offline fallback.

```mermaid
flowchart LR
    Player --> Controls[Keyboard or touch controls]
    Controls --> Scenes[Phaser scenes]
    Scenes --> Menus[Title and level select]
    Scenes --> Game[Game scene and HUD]
    Game --> LevelManager[Level manager]
    LevelManager --> LevelData[JSON level definitions]
    Game --> Entities[Player, enemies, NPCs, and pickups]
    Game --> State[Game state and scoring]
    State --> Save[Save manager]
    Save --> BrowserStorage[(Browser local storage)]
    Game --> Audio[Music and sound effects]
    Game --> Advisor[Royal advisor]
    Advisor --> Context[Level, objective, and nearby hazards]
    Context --> AdvisorLogic[Advisor response logic]
    AdvisorLogic --> AIClient[AI client when configured]
    AdvisorLogic --> Offline[Authored Bangla fallback]
```

## Player workflow

```mermaid
flowchart TD
    Start[Launch game] --> Title[Title screen]
    Title --> Select[Choose a level]
    Select --> Play[Play as Gopal]
    Play --> Actions[Move, jump, collect items, and avoid hazards]
    Actions --> NeedHelp{Need a hint?}
    NeedHelp -- Yes --> Ask[Ask the royal advisor]
    Ask --> Reply[Receive a context-aware Bangla answer or offline hint]
    Reply --> Actions
    NeedHelp -- No --> Goal{Objective complete and exit reached?}
    Goal -- No --> Actions
    Goal -- Yes --> SaveProgress[Save score and unlock the next level]
    SaveProgress --> More{More levels?}
    More -- Yes --> Select
    More -- No --> Finish[Complete the adventure]
```

## Quickstart

```bash
npm install
npm run dev        # http://localhost:5173
npm run check      # identity + secret scan + level validation + typecheck + tests + build
npm run test:e2e   # Playwright smoke tests (first run: npx playwright install chromium)
```

Requires Node 20+. No `.env.local` is needed to play.

## Levels

| # | Name | Setting | Goal |
|---|------|---------|------|
| 1-1 | Gopal Enters the Court | Royal Court | Learn to move, jump, double jump and stomp; Raja welcomes you. Reach the flag. |
| 1-2 | The King's Trouble | Palace | Springs and a moving platform; Montri sends his guards. Reach the flag. |
| 1-3 | Gopal's Fishy Business | Riverside fish market | Dodge or stomp angry fish sellers and fetch the king's **Hilsa**. The exit stays shut until you have it. |
| 1-4 | Gopal vs. The Ghost | Moonlit haunted palace | Avoid floating ghosts and spikes, find the hidden **Royal Key** to unlock the exit. |
| 1-5 | Gopal's Greatest Trick | Grand throne hall | Outsmart the guards, survive the Montri encounter, reach the throne and expose him. |

Beat a level to unlock the next. Best coins and score are saved per level
(only that level's score counts, not the whole run).

## Controls

| Action | Keys |
|--------|------|
| Move | A / D or ← → |
| Jump | Space, W, Z or ↑ (hold for a higher jump) |
| Double jump | Press jump again in the air (once per jump) |
| Royal advisor | H, or tap the advisor's face in the HUD |
| Mute | M, or the speaker icon in the HUD |
| Pause | Esc or P |
| Restart level | R |
| Tuning panel | ~ |
| Level select | ←/→ choose, Enter play, 1–9 quick play, **U unlock all levels** |

Touch controls appear automatically on touch devices.

## What we added to the starter

**Mechanics**
- **Double jump**: one extra air jump at ~85% strength, refilled on landing,
  stomping and springs; also works after walking off a ledge (`src/entities/DoubleJumpPlayer.ts`).
- **Level objectives**: a level can require an item before its exit opens
  (`objective` in level JSON); the HUD shows the objective and updates it on pickup.
- **Fair restarts**: dying or pressing R resets coins and score to what you had
  when you entered the level, so nothing can be farmed.

**Entities** (all registered in `src/content/index.ts`)
- `enemy.walker` palace guard, `enemy.fishseller` angry fish seller, floating ghosts.
- `item.hilsa` (1-3) and `item.key` (1-4) objective pickups.
- `npc.keeper` with portraits for Raja Krishnachandra, Montri and the ghost.

**Presentation**
- Painted backgrounds per level, sprite characters, maroon-and-gold royal UI.
- Background music plus synthesised Web Audio sound effects (jump, double jump,
  coin, stomp, hurt, pickup, level complete), all silenced by mute.

## AI integration — the royal court advisor (রাজ-পণ্ডিত)

Press **H** in a level. The game pauses and the advisor answers in short, polite,
funny Bangla. Ask with keys **1–3**:

1. আমি এখন কী করব? (what should I do now?)
2. এটা কীভাবে পার হব? (how do I get past this?)
3. একটা মজার কথা বলুন (tell me something funny)

or type your own question and press Enter. **Esc** closes the panel. After two
deaths in a level, a small note suggests asking him.

**What he knows.** Each request includes the level, its objective and whether
it is done, coins, lives, deaths in this level, and the hazards just ahead of
Gopal (guard, fish seller, ghost, spikes, gap, spring, moving platform). The
system prompt lists true facts read from the level JSON, so he does not invent
mechanics. Code: `src/ai/advisor.ts`, UI: `src/scenes/AdvisorScene.ts`.

**Offline behaviour (the default).**
- If `VITE_AI_BASE_URL` is not set, the game makes **no network requests** and
  answers from hand-written Bangla lines (at least three per level and state).
- With AI enabled, a reply is rejected and replaced with an offline line on
  timeout (4 s), network error, empty reply, a reply with no Bangla text, or a
  reply longer than 160 characters. After a failure the advisor stays offline
  for 60 seconds.
- Every answer carries a tag: **AI** or **অফলাইন**.
- Requests never block the game loop; a reply that arrives after the panel is
  closed or the level restarts is ignored.

**Enable live AI (local only).** Create `.env.local` (git-ignored, never commit it):

```bash
VITE_AI_BASE_URL=/llm/v1
VITE_AI_API_KEY=your-key
VITE_AI_MODEL=auto
```

See `docs/AI.md` for the dev proxy and provider setup. Never put a key in
`src/` or on a hosted build: anything prefixed `VITE_` is public.

## Project map

```
src/
  ai/          client.ts (OpenAI-compatible, timeouts), advisor.ts
  content/     entity registry, player spec
  entities/    Player, DoubleJumpPlayer, enemies, pickups, NPCs
  levels/      level JSON (world1/1-1 … 1-5) and worlds.ts
  scenes/      Boot/Title, LevelSelect, Game, Hud, Pause, Result, Advisor
  systems/     GameState, SaveManager, InputManager, music, Sfx
tests/unit     Vitest (game state, double jump, advisor, save, validation)
tests/e2e      Playwright smoke tests
```

## Credits

- **Art** (Gopal, Montri, Raja, guards, fish seller, ghost, advisor portrait,
  level backgrounds): created by the team with an AI image generator.
- **Music** (`audio/`): royalty-free tracks chosen by the team.
- **Sound effects**: synthesised in code with the Web Audio API (`src/systems/Sfx.ts`).
- **Font**: Noto Sans Bengali, SIL Open Font License 1.1, via `@fontsource/noto-sans-bengali`.
- **Engine**: Phaser 3 (MIT). Built on the Decodify starter by Forkship.
- **AI use during development**: Claude Code (Anthropic) assisted with code.

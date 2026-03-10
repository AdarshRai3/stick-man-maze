# Stick Man Maze FPS (Browser-Only, Frontend-Only)

Build a **2D web game** where:
- Player is a **blue stick man**
- Enemies are **red stick men**
- Game takes place inside a **maze**
- Enemy count increases by level from **1 to 10**
- Supports:
  - **Desktop**: mouse + keyboard
  - **Mobile**: touch controls

No backend. Everything runs in the browser.

---

## 1) Game Vision

This is a **2D top-down FPS-style survival shooter**:
- You move through a maze.
- Red stick men search for you and try to kill you quickly.
- Each level has a new maze layout and more enemies.
- Clear a level by surviving and defeating all enemies.

---

## 2) Core Rules (Defined)

### Objective
- Defeat all red stick men in the current level.
- Survive until level 10 to win.
- Defeat all enemies within `3:00` each level.

### Lose Condition
- Player HP reaches 0.
- Level timer reaches 0.

### Win Condition
- Complete level 10 (all enemies defeated).

### Level System
- Level `n` has:
  - `n` enemies (level 1 = 1 enemy, ..., level 10 = 10 enemies)
  - Grid size increases from `11x11` (level 1) to `27x27` (level 10)
  - Different maze layout (new seed + decorations)
  - Different wall/floor color theme
  - Slightly harder AI reaction speed and movement speed

### Player Rules
- Color: **Blue**
- Base HP: `100`
- Base speed: `2.6` units/frame (tune later)
- Weapon: single pistol
- Starting ammo: `30`
- Fire cooldown: `180ms`
- Damage per shot: `25`
- Collectables:
  - Health pack (`+HP`)
  - Ammunition (`+ammo`)
  - Explosive (`+1` explosive use)

### Enemy Rules
- Color: **Red**
- HP: `50`
- Uses chase/search behavior
- Attacks when in line-of-sight and within range
- Enemy bullet damage: `10`
- Enemy fire cooldown: `450ms` (reduce slightly on higher levels)

### Combat Rules
- Bullets collide with maze walls and entities.
- Friendly fire between enemies: off (MVP).
- Headshots: optional (skip in MVP).
- Bomb blast kills enemies in a `3x3` tile area.

### Fairness Rules
- Spawn player and enemies at safe distance.
- 1.5s spawn shield for player at level start.
- Keep at least one escape corridor in maze generation.

---

## 3) Controls

### Desktop (Mouse + Keyboard)
- `W/A/S/D`: Move
- `Mouse Move`: Aim direction
- `Left Click`: Shoot
- `Shift + W`: Plant explosive bomb
- `Shift + S`: Start nearest planted bomb timer (`5s`)
- `Esc`: Pause

### Mobile (Touch)
- **Left virtual joystick**: Move
- **Right aim pad**: Aim
- **Fire button**: Shoot
- **Pause button**: Pause

Implementation notes:
- Use pointer/touch events (`pointerdown`, `pointermove`, `pointerup`) for unified handling.
- Keep control UI fixed with CSS overlays.

---

## 4) AI Behavior (Search + Kill ASAP)

Each enemy runs a simple state machine:

1. **Patrol/Search**
   - Roam nearby maze nodes.
   - Periodically pick a random reachable node.

2. **Investigate**
   - If player was seen recently, move to last known position.

3. **Chase**
   - If player visible (line-of-sight not blocked by walls), chase directly.
   - Use A* pathfinding when direct movement blocked.

4. **Attack**
   - If in attack range + line-of-sight, stop/strafe and fire.

5. **Reacquire**
   - If player lost, search nearby sectors for a few seconds.

Difficulty scaling per level:
- +enemy speed
- -enemy reaction delay
- -enemy fire cooldown (slightly)

---

## 5) Technical Stack (Frontend Only)

- `HTML5 Canvas` for rendering
- `Vanilla JavaScript` (or TypeScript optional)
- `CSS` for HUD + touch controls
- `requestAnimationFrame` game loop
- `localStorage` for settings/high score

No backend services, no database, no server logic required for MVP.

---

## 6) Project Structure

```text
stick-man-game/
  index.html
  src/
    main.js
    game.js
    config.js
    engine/
      loop.js
      input.js
      collision.js
      pathfinding.js
      renderer.js
    entities/
      player.js
      enemy.js
      bullet.js
    systems/
      levelManager.js
      mazeGenerator.js
      aiSystem.js
      combatSystem.js
      hudSystem.js
    ui/
      mobileControls.js
      pauseMenu.js
  assets/
    sfx/
    fonts/
  styles/
    main.css
  README.md
```

---

## 7) Build Plan (Step-by-Step)

### Phase 1: Skeleton + Loop
1. Create `index.html` with canvas and HUD.
2. Add fixed canvas size with responsive scaling.
3. Implement game loop (`update`, `render`, delta time).

### Phase 2: Movement + Shooting
1. Add player entity with movement and collision.
2. Add mouse aiming and shooting.
3. Add bullet physics + wall collision.

### Phase 3: Maze + Level System
1. Add grid maze generator (DFS/backtracking or presets).
2. Spawn player + enemies with safe distance.
3. Add level completion and transition.

### Phase 4: Enemy AI
1. Add enemy state machine (search/chase/attack).
2. Add line-of-sight ray checks against walls.
3. Add A* pathfinding on maze grid.

### Phase 5: Mobile Controls
1. Add on-screen joystick + aim pad + fire button.
2. Tune touch dead zones and sensitivity.
3. Test mobile orientation + resize behavior.

### Phase 6: Polish
1. Add hit flash, muzzle effects, sound.
2. Add pause menu, restart, level UI.
3. Add game-over and victory screens.

---

## 8) Suggested Gameplay Numbers (Starting Point)

- Player HP: `100`
- Enemy HP: `50`
- Player speed: `2.6`
- Enemy speed: `1.6 + level*0.08`
- Player fire cooldown: `180ms`
- Enemy fire cooldown: `450ms - level*10ms` (cap at `300ms`)
- Enemy vision range: `320px`
- Enemy attack range: `260px`
- Bullet speed: `8.5`

Tune after playtesting.

---

## 9) MVP Acceptance Criteria

- Runs in browser with no backend.
- Desktop controls (WASD + mouse + click) work.
- Mobile touch controls work.
- 10 levels implemented.
- Enemy count equals level number.
- Maze changes each level.
- Enemy AI can find, chase, and attack player.
- Enemies shoot at the player.
- 3-minute level timer is active and causes loss when expired.
- Collectable objects (health, explosive, ammo) are present and functional.
- Score and K/D ratio are visible during gameplay.
- Laser sight is used for aiming (no crosshair).
- Win/lose conditions and restart flow work.

---

## 10) Optional Enhancements (After MVP)

- Multiple weapons (shotgun, burst gun)
- Power-ups (heal, shield, speed)
- Fog-of-war minimap
- Smarter squad AI (flank behavior)
- Local co-op (same device) mode

---

## 11) How to Run Locally

Because this is frontend-only:

1. Open folder in VS Code.
2. Use a local static server (recommended), for example:
   - VS Code Live Server extension, or
   - `cmd /c npx serve -s .`
3. Open browser at the local URL.

Do not use backend APIs for MVP.

---

## 12) Implementation Notes

- Use fixed internal resolution (e.g., `1280x720`) and scale to fit viewport.
- Keep gameplay in world units, not screen pixels.
- Centralize constants in `config.js` for easier balancing.
- Use spatial partitioning (grid buckets) if bullet/enemy count grows.
- Keep AI updates throttled (e.g., path recompute every 200ms) for performance.

---

## 13) Next Action

Start with **Phase 1 + Phase 2** and get one playable test room before adding full maze and AI complexity.

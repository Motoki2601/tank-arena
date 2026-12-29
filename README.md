# TANK ARENA

Original browser-based tank battle game inspired by ricochet mechanics. No original game assets or level data. Japanese UI. Twenty original missions.

## Play / deployment

1. In GitHub repository Settings → Pages, choose Deploy from a branch → main → / (root) → Save.
2. Once Pages reports deployment, open the URL shown in Settings. No build, CDN, API, or secrets required.

Local: run `python3 -m http.server 8080` then open http://localhost:8080. ES modules require HTTP, not a file preview.

## Rules
- Brick blocks break from mine blasts. Extra life every 5 missions. After a miss, destroyed enemies and blocks stay destroyed.
- Enemies: brown (turret), gray (slow), teal (fast non-bouncing shell), pink (rapid, ricochet aim), yellow (mine layer), green (turret, double ricochet).

## Controls
- Touch: landscape only. Tap the arena to fire at that point (hold to keep firing). Left stick moves; right stick aims on light tilt and fires on strong tilt (outer zone). The guide shows one ricochet and highlights current predicted enemy hits; player rounds are cyan and enemy rounds orange-red. Mine button. Separate pointer IDs for multitouch; controls sit outside the arena in landscape.
- PC: WASD / arrows, mouse to aim, hold left click or Space to shoot, E for mine.
- Gamepad: left stick move, right stick aim, RT/RB fire, A mine (standard mapping; hardware validation pending).
- Pause button; changing tabs pauses automatically.

## Architecture
- `physics.js`: swept circle/rectangle collision and ricochet math; fixed step 120 Hz.
- `world.js`: simulation, enemy AI, stage progression, mines.
- `stages.js`: original level data.
- `input.js`: keyboard, mouse, touch, gamepad adapter.
- `render.js`: dependency-free Canvas 2.5D renderer, replaceable by a Three.js renderer.
- `main.js`: fixed-step loop and UI.

## Test
`npm test` (Node 20+, no install necessary).

## Known limitations
This is an initial scaffold, not a full recreation. Canvas pseudo-3D, not true Three.js 3D; JS ES modules, not TypeScript. No multiplayer. Bullet-wall corners use an inflated AABB approximation, and bullet-bullet collisions are sampled at 120 Hz. Physical iPhone/gamepad playtesting and full balance testing remain.

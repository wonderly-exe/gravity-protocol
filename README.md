# Gravity Protocol

**Break the laws. Control the universe.**

An interactive 3D physics laboratory that runs in the browser. The Gravity Engine has failed, and you bring the facility back under control by reversing, steering and switching off gravity. Every moving object is a real rigid body: nothing in a mission is a pre-recorded animation.

![Gravity Lab](docs/screenshots/gravity-lab.jpg)

| | |
|---|---|
| ![Title](docs/screenshots/title.jpg) | ![Mission select](docs/screenshots/menu.jpg) |
| ![Zero Point](docs/screenshots/zero-point.jpg) | ![Inversion](docs/screenshots/inversion.jpg) |
| ![Orbital](docs/screenshots/orbital-breach.jpg) | ![Containment Breach](docs/screenshots/containment-breach.jpg) |

The mission-select shot uses sample progress. Images are 1600×900 at the High quality setting.

## Main features

- **Cinematic opening.** A skippable sequence that takes you from the void into the facility.
- **Gravity Lab.** A sandbox with six kinds of object (up to 36 at once), a gravity direction dial, a strength slider, zero-g, invert, pause and reset. You can grab and throw anything, and the consoles inside the 3D room work too.
- **Three missions and a challenge**, each with its own rules:

| Mode | Goal | Main idea |
|---|---|---|
| Zero Point | Guide the energy core through two gates and dock it | The core is too heavy to lift at 1 g, so switch gravity off |
| Inversion | Move fragile cargo without hard impacts | Ease the gravity strength while the field is reversed |
| Orbital | Energise five nodes around a reactor | No tether: steer orbs with field direction only |
| Containment Breach | Shut down six emitters against the clock | Throw slugs in zero-g; accuracy counts |

- **Step-by-step guidance.** Every mission shows the next thing to do, marks it in the chamber and highlights the control it needs. The clock waits for your first move.
- **Hints.** After three failed tries at a stage, a hint explains the technique and arrows in the chamber draw the route. Losing counts as a failed try, and so does restarting or leaving a run after 8 seconds.
- **Scoring and ranks** (S to D) from time and accuracy. Best results are saved in your browser.
- **Synthesized sound.** Ambience, impacts and cues are generated live with Web Audio, with volume and mute controls.
- **Keyboard, mouse and touch**, with layouts for phones in both orientations.
- **Automatic quality.** The app measures its own frame rate and moves between Low, Medium and High.

## Controls

| Input | Action |
|---|---|
| Drag an object | Grab it with the tether; release to throw |
| Drag empty space / scroll | Orbit / zoom the camera |
| `A` `D` or `←` `→` | Turn the gravity direction |
| `W` `S` or `↑` `↓` | Gravity strength |
| `F` | Invert gravity |
| `Z` | Zero gravity on / off |
| `Space` | Pause / resume the simulation |
| `R` | Reset |
| `1` to `6` | Spawn an object (Gravity Lab) |
| `H` | Show or hide an unlocked hint |
| `M` | Mute |
| `Esc` | Menu |

Some missions lock individual controls as part of the puzzle.

## Run locally

You need [Node.js](https://nodejs.org) 22.12 or newer. Run these in a terminal:

```bash
git clone https://github.com/wonderly-exe/gravity-protocol.git   # download the project
cd gravity-protocol                                          # enter its folder
npm install                                                  # install dependencies
npm run dev                                                  # start the development server
```

`npm run dev` prints `Local: http://localhost:5173/`. Open that address. Press `Ctrl+C` in the terminal to stop.

Other commands, run from the same folder:

| Command | What it does | Success looks like |
|---|---|---|
| `npm test` | Runs the scoring and mission-rule tests | `20 passed` |
| `npm run typecheck` | Checks types without building | No output |
| `npm run build` | Type-checks, then writes the site to `dist/` | `built in …` |
| `npm run preview` | Serves `dist/` at `http://localhost:4173/` | A `Local:` address |

If the page says WebGL is unavailable, turn on hardware acceleration in your browser's system settings.

## Deploy to Cloudflare Pages

The build is a static site: no server, environment variables or API keys.

### Option A: connect the GitHub repository

Every push to `main` then redeploys the site.

1. In the [Cloudflare dashboard](https://dash.cloudflare.com), open **Workers & Pages** and select **Create application**.
2. Choose **Pages** (it may be a small **Get started** or **Continue to Pages** link at the bottom), then **Import an existing Git repository**.
3. Sign in to GitHub, pick `gravity-protocol` and select **Begin setup**.
4. Enter:

   | Setting | Value |
   |---|---|
   | Production branch | `main` |
   | Build command | `npm run build` |
   | Build output directory | `dist` |

5. Select **Save and Deploy**. The site appears at `https://<project-name>.pages.dev`.

`.node-version` asks for Node 22. If the build log shows an older version, add an environment variable `NODE_VERSION` = `22` and redeploy.

Cloudflare now steers new Git projects towards Workers Builds. Pages still works, and is the simpler fit for a static site like this one.

### Option B: upload from your computer

Run in the project folder:

```bash
npm run build                                                      # create dist/
npx wrangler login                                                 # sign in to Cloudflare in the browser
npx wrangler pages deploy dist --project-name gravity-protocol     # upload dist/
```

The last command ends by printing the site's `pages.dev` address. Choose A or B at the start: a Git-connected project can't be switched to direct uploads later.

`public/_headers` sets long-term caching for hashed assets and basic security headers. Asset paths are relative, so the build also works on other static hosts and in subfolders.

## Tech stack

React 19, TypeScript, Vite, Three.js, React Three Fiber, drei, Rapier (WebAssembly), GSAP (camera and opening), Framer Motion (interface), Zustand (state), Tailwind CSS and Lucide icons.

## Architecture

```
src/
  game/      Rules and state: store, missions, scoring, saved progress. No rendering.
  physics/   Rapier world, step director, tether, bodies, impact events.
  scene/     Facility, lighting, camera, effects, one stage per mission.
  audio/     Web Audio engine and its bridge to game events.
  ui/        Menus, HUD, settings, keyboard input.
  lib/       Small shared helpers.
tests/       Unit tests for scoring and mission rules.
```

- **Two kinds of state.** Zustand holds what the interface shows. Values that change every step (current gravity, tether load) live in `game/runtime.ts`, so the 60 Hz loop never re-renders React.
- **Missions are data plus logic.** Each file in `game/missions/` declares its bodies, limits, locks, win conditions, guidance and hint, and the Director runs them. A new mission needs a mission file, a stage and an entry in `missions/index.ts`.
- **Events, not calls.** Impacts and cues go through `physics/effects.ts`; sound and visuals subscribe.

## Physics implementation

- Rapier runs at a fixed 1/60 s step, separate from the display rate.
- The gravity controls change the world's real gravity vector, eased over a few steps. Sleeping bodies are woken so that they respond.
- The tether is a spring-like force with a hard cap and a speed limit. That cap is why the Zero Point core can't be lifted at 1 g.
- Impact strength is the change in velocity that gravity and the tether don't explain. It drives sparks, sound and cargo damage.
- Hazards and targets use Rapier contacts and body positions, never scripted timers.

## Known limitations

- **Frame rate on real integrated graphics is not measured yet.** Development used a software renderer, so the Auto setting is the safeguard. If it feels slow, choose **Low** in Settings.
- The first load is roughly 1.3 MB compressed, mostly the physics engine.
- Progress is stored in one browser. Clearing site data removes it.
- The browser console shows two deprecation warnings from libraries (`THREE.Clock` and Rapier's initialiser). They have no effect.
- Tested in Chromium only; Firefox and Safari have not been checked.

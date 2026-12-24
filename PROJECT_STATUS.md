# Project status

Updated 2026-12-24. Vision: `PROJECT_CONTEXT.md`. Setup and architecture: `README.md`.

## Implemented

Opening, title, mission select, Gravity Lab, Zero Point, Inversion, Orbital, Containment Breach, results, settings, synthesized audio, saved progress, step-by-step guidance, hints after three failed tries, touch and phone layouts, automatic quality tiers.

## Verified (Chromium, software renderer)

- All four modes won with real mouse and keyboard input.
- Losing works in Inversion, Orbital and Containment Breach. Zero Point was seen losing 20 integrity per barrier hit, but not played down to zero.
- 25 Gravity Lab checks, including 3D consoles, throwing, the 36-object cap and camera orbit.
- Touch drag, release and buttons at 844×390.
- GPU resource counts stay level when switching modes repeatedly.
- All four modes won by a scripted player that does only what the on-screen guidance says.
- Hint unlock on the third failure, in the results screen, briefing, menu and HUD.
- 20 unit tests, type check, production build.

## Decisions

- Per-step values stay out of React state (`game/runtime.ts`).
- Zero Point has a force-capped tether so that zero-g is required, not optional.
- Orbital has no tether; orbs are damped so they can be steered instead of swinging.
- Guidance is computed from live physics state in each mission's `guide()`, so it can't drift from the rules.
- Bloom is the only post-process, to suit integrated graphics.
- Sound is synthesized, so there are no audio files to license or download.
- `window.__gp` (test probe) exists only in development or with `VITE_QA=1`.

## Known issues

- Frame rate on real integrated graphics is unmeasured.
- Firefox and Safari are untested.
- Library deprecation warnings: `THREE.Clock`, Rapier initialiser.

## Next

1. Play on the target laptop and tune the quality tiers from the real frame rate.
2. Check Firefox and Safari.
3. Deploy to Cloudflare Pages.

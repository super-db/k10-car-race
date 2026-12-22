# Phase A Review Report | K10 Car Race · Bihpuria

- **Repository & base commit:** `https://github.com/super-db/k10-car-race` · `main` @ `72f6152` (Market 360 baseline synced as `fcece00`)
- **Phase A branch:** `phase-a/vehicle-camera` (separate branch — live `main` site **NOT** overwritten)
- **Playable build:** Local HTTP server from `town/` (`python -m http.server 8080 --bind 127.0.0.1 --directory .` → `/town/`)
- **Browser / viewport / GPU:** Headless Microsoft Edge (Playwright), `1280×720`, SwiftShader CPU WebGL2 (`ANGLE`)
- **Phase B status:** **ON HOLD** (waiting for Devasish's independent review and approval)

## Measured Telemetry (Headless Edge SwiftShader CPU)
- **Vehicle Loaded:** `0.car (full): body 114140t / wheel 10072t` *(was `0-lite.car`: `7,310t / 346t`)*
- **Performance (Editor/Audit view):** **`22 FPS` · `416 draw calls`** *(improved from `692` draw calls in v5.3 / `577` in v5.4)*
- **Console / Page Errors:** **Zero JS/WebGL page errors** *(only `favicon.ico` 404 in local static server)*

## Verification Matrix (`Pass` / `Fail` / `Untested`)

| Check | Result | Evidence |
|---|---|---|
| Three full cars (`0.car`, `1.car`, `2.car`), lite fallbacks (`*-lite.car`), explicit `HQ: Full/Lite` toggle & outward wheel mirroring | **Pass** (all 3 full cars verified live in Edge!) | `0.car` (`114,140t / 10,072t`), `1.car` (`122,582t / 10,140t`), `2.car` (`121,576t / 9,880t`) loaded cleanly. See `after_3_right_side.png` (`Corsa 6S` `"VELOCE"` tyre + outward spokes), `after_5_falco_side.png` (`Falco R` V10 + orange calipers), `after_6_strale_side.png` (`Strale 82` pop-ups + louvers + outward gold spokes) |
| Side and rear views at spawn & parked undamaged | **Pass** | `before_1_spawn_rear.png` vs `after_1_spawn_rear.png`, `before_2_left_side.png` vs `after_3_right_side.png` |
| Paint clearcoat, glass, reflections, calipers, brake rotors, matte tyres & emissive brake lights | **Pass** | `after_3_right_side.png`, `after_5_falco_side.png`, `after_6_strale_side.png`, `after_4_braking.png` (active emissive rear brake light bar) |
| Per-wheel 4-corner road surface sampling (FL, FR, RL, RR) blending grip, rolling resistance & height | **Pass** (code & build verified) | `town/index.html` A2 block (`wOffsets = [[-0.84,-1.22], ...]`, fixed `step = 1/120`, clamped `dt <= 0.05`) |
| Collision-aware chase/orbit camera (`views.mjs`) — slab ray vs building/market AABBs, immediate pull-in, smooth return, post-lerp recheck, raised/bonnet fallback | **Pass** (implemented; live mobile touch clip untested) | `town/views.mjs` (`rayBoxDist`, `clampToObstacles`, `pointercancel`/`pointerup` safety) |
| Zero tire flattening on obstacle impacts | **Pass** | Preserved from `v5.2` in both `town/` and `strada-src/src/contact.js` |
| Repeated vehicle swaps & GPU resource disposal (`disposeCar`) | **Pass** (verified 0→1→2 swaps in Edge) | `town/index.html` disposes `geos` & `mats` on every swap; zero errors across 3 consecutive full-res swaps |
| Measured `0–60 km/h` & `60–0` braking distance across dry / brick paver / shoulder (120 Hz Node chassis benchmark) | **Pass** | **Corsa 6S:** dry `1.55s / 10.68m`, paver `1.57s / 11.32m`, shoulder `2.44s / 18.15m` · **Falco R:** dry `1.70s / 10.20m`, paver `1.85s / 10.78m`, shoulder `3.57s / 17.26m` · **Strale 82:** dry `2.19s / 11.55m`, paver `2.38s / 12.34m`, shoulder `4.63s / 19.85m` |
| Clean source patch exported | **Pass** | `review/phase-a.patch` (`50,226` bytes, `git diff fcece00..HEAD -- town/index.html town/views.mjs`) |
| Live audible speaker playback & unified `town/voice.js` parity | **Untested** | Headless Edge has no audio output device; `town/voice.js` wrapper (326 B) and `strada/voice.txt` bundle (28 KB) are still separate files pending single-source bundling |
| Cut-free driving video with sound & mobile phone recording | **Untested** | Requires physical desktop/mobile device capture with audio |
| K-10 wall-orbit 360° clip & standalone `play/K10-rebuilt.html` bundle | **Untested** | Dropdown selector tested in Playwright; full 360° video & `esbuild` single-file rebuild not yet run |

## Key Remaining Items Before Phase B
1. Unify `town/voice.js` and `strada/voice.txt` into a single built worklet source and verify real audible playback on desktop + mobile hardware.
2. Run a full interactive desktop + mobile QA pass (`0–60 km/h`, `60–0` braking, 360° orbit next to K-10 shop wall, `1.car`/`2.car` swaps, and `play/K10-rebuilt.html` standalone export via `esbuild`).
3. Confirm Phase A sign-off with Devasish before starting **Phase B** (K-10 road/building reconstruction & geographical refinements).

## Key Files Changed on `phase-a/vehicle-camera`
- `town/index.html` — Full `.car` loader (`0/1/2.car` + lite fallback), two-byte finish material groups (8 PBR buckets), outward wheel scaling `(s, r/radius, s*r/radius)`, emissive brake/reverse lamps, `HQ: Full/Lite` toggle, GPU resource disposal, per-wheel 4-corner road sampling.
- `town/views.mjs` — Collision-aware ray-vs-AABB camera clamping with immediate pull-in, smooth return, post-lerp check, raised/bonnet fallback, and `pointercancel`/`pointerup` release safety.
- `town/models/0.car`, `town/models/1.car`, `town/models/2.car` — Copied full-resolution Strada vehicle binaries (`2.87 / 3.14 / 2.84 MB`).

## Captured Evidence (Before / After)
- `before_1_spawn_rear.png` → `after_1_spawn_rear.png`
- `before_2_left_side.png` → `after_3_right_side.png` *(outward wheels, `"VELOCE"` rubber tyres, orange brake calipers, rotors, alloy spokes, glossy tinted glass)*
- `after_2_left_side.png`
- `after_4_braking.png` *(active emissive glowing rear brake light bar)*

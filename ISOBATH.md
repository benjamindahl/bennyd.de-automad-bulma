# Isobath Engine Integration (`bennyd.de-automad-bulma`)

Documentation for the hydrographic contour-line (`isobath`) engine integrated into the Plan-Sheet portfolio theme.

## File Locations

- Engine modules (`src/js/isobath/`):
  - `src/js/isobath/types/pattern.ts` — `PatternConfig`, `WaterRipple`, `ContourPolyline`, `AspectRatioKey`, `Point2D`
  - `src/js/isobath/noise.ts` — deterministic Mulberry32 PRNG (`hashSeedString`, `createRng`) and `SeededSimplex` (2D/3D)
  - `src/js/isobath/hydrography.ts` — `evaluateHydrographicField` (anisotropic flow, 2-stage domain warp, swell interference, damped radial ripples)
  - `src/js/isobath/contours.ts` — `extractWaterContours` (Marching Squares, segment chaining, Chaikin smoothing, hand-drawn wobble, ink breaks)
  - `src/js/isobath/renderer.ts` — `renderContoursToCanvas`, `buildPlotterSvg`, `ISOBATH_THEMES`, `resolveIsobathTheme`
  - `src/js/isobath/presets.ts` — `DEFAULT_CONFIG` and `CURATED_PRESETS`
- Entry point: `src/js/main.ts`
  - Initializes `[data-isobath-prehero]` (interactive light canvas + `[data-isobath-reset]` + `[data-isobath-skip]`)
  - Initializes `[data-isobath-dark]` (calm dark canvas in `#hero-dark`)
  - Handles `[data-hover-header]`, live `[data-coords]`, and `[data-reveal]` `IntersectionObserver`
- Built bundle: `dist/portfolio.js` (loaded in `portfolio.php` and `project.php`)
- Static project & portrait SVGs: `/Users/benny/Documents/Development/Sites/bennyd.de/shared/svg/` (`prj-01.svg`..`prj-08.svg`, `fig-02.svg`)

## URL Query Parameter Mapping (`isobath` Web App → `PatternConfig`)

When copying a URL from the `isobath` studio web app (e.g. `/?seed=BUCHT-4082&m=l&spd=0.30&...`), map query parameters to `PatternConfig` in `src/js/isobath/presets.ts` (`DEFAULT_CONFIG`) and `src/js/main.ts`:

| Query Param | `PatternConfig` Field | Type / Values | Current Default |
| --- | --- | --- | --- |
| `seed` | `seed` | `string` (max 32 chars) | `'BUCHT-4082'` |
| `m` | `mode` | `'l'` → `'live'`, `'s'` → `'static'` | `'live'` |
| `spd` | `flowSpeed` | `number` (`0.1` – `2.0`) | `0.30` |
| `mi` | `mouseInteraction` | `'1'` → `true`, `'0'` → `false` | `true` (`false` on dark hero) |
| `rs` | `rippleStrength` | `number` (`0.1` – `1.5`) | `0.40` |
| `c` | `contourCount` | `number` (`8` – `44`) | `12` |
| `sc` | `scale` | `number` (`0.8` – `4.5`) | `2.05` |
| `ang` | `flowAngle` | `number` (`0` – `360` deg) | `18` |
| `an` | `anisotropy` | `number` (`1.0` – `4.0`) | `1.40` |
| `tb` | `turbulence` | `number` (`0.0` – `2.2`) | `0.60` |
| `sw` | `swellMix` | `number` (`0.0` – `1.0`) | `0.38` |
| `cs` | *(theme palette)* | Ignored by engine; Plan-Sheet uses monochrome `IsobathThemeOptions` | `'light'` / `'dark'` |
| `lw` | `strokeWidth` | `number` (`0.35` – `2.2`) | `1.15` |
| `ie` | `indexEvery` | `number` (`0` off, or `3` – `7`) | `5` |
| `iw` | `indexWeight` | `number` (`1.2` – `3.2` multiplier) | `2.15` |
| `wb` | `wobbleAmount` | `number` (`0.0` – `3.5` px) | `0.00` |
| `wf` | `wobbleFrequency` | `number` (`0.4` – `2.5`) | `1.10` |
| `sm` | `smoothingPasses` | `number` (`0` – `3` Chaikin passes) | `2` |
| `ib` | `inkBreaks` | `number` (`0.0` – `0.35`) | `0.03` |
| `ar` | `aspectRatio` | `'free'`, `'1:1'`, `'a4-portrait'`, `'a4-landscape'`, `'16:9'` | `'free'` |
| `fr` | `showFrame` | `'1'` → `true`, `'0'` → `false` | `false` |

## Monochrome Plan-Sheet Themes (`IsobathThemeOptions`)

Defined in `src/js/isobath/renderer.ts` (`ISOBATH_THEMES`):

- **`light`** (`[data-isobath-prehero]`):
  - `background`: `#f0f0ed`
  - `minorStroke`: `#888888`
  - `indexStroke`: `#000000`
  - `frameStroke`: `#000000`
  - `captionColor`: `#000000`
- **`dark`** (`[data-isobath-dark]`):
  - `background`: `#000000`
  - `minorStroke`: `#2a2a2a`
  - `indexStroke`: `#4a4a4a`
  - `frameStroke`: `#4a4a4a`
  - `captionColor`: `#888888`

Both `renderContoursToCanvas(...)` and `buildPlotterSvg(...)` accept either `'light' | 'dark'` or a partial `IsobathThemeOptions` object to override individual colors (e.g. `background: '#ffffff'`).

## Rebuilding JS & Regenerating SVGs

Rebuild `dist/portfolio.js` after any change in `src/js/**`:

```sh
npm --prefix /Users/benny/Documents/Development/Themes/bennyd.de-automad-bulma run build:js
```

To regenerate static monochrome SVGs in `/Users/benny/Documents/Development/Sites/bennyd.de/shared/svg/`, import `buildPlotterSvg` from `src/js/isobath/renderer.ts` with a `PatternConfig` and `{ mode: 'light', background: '#ffffff' /* or '#f0f0ed' */, minorStroke: '#666666', indexStroke: '#000000' }`, bundle with `node_modules/.bin/esbuild --bundle --platform=node --format=esm`, and run via `node`.

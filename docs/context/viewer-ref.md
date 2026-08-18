# Viewer — Reference

> Domain: viewer
> Updated: 2026-08-18
> Snapshot, not a log. Replace stale entries — never append without pruning.

## What exists
- N-dimensional shape engine supporting 0D (point) through 4D (tesseract), with rotation in any of the valid axis-pair planes for the current dimension (1 plane at 2D, 3 at 3D, 6 at 4D)
- Extrude (dimension+1, prism/Cartesian-product construction) and project (dimension-1, perspective or orthographic) — the two well-defined dimension-changing operations
- Live 3D rendering via Three.js: WebGL renderer, free camera orbit, colored/labeled axis reference lines, depth-based edge coloring
- Image → 2D shape pipeline: upload any image, extract its outline as a simplified point/edge list, use it exactly like any built-in preset shape (rotate, extrude, project)
- Direct-jump dimension buttons for custom (image-derived) shapes: view the same extracted outline as 1D, 2D, 3D, or 4D in one click

## Where it lives
| Component | Path | Notes |
|---|---|---|
| Core math engine | `src/ndim.ts` | `rotate`, `project`, `extrude`, plus `point`/`segment`/`square`/`cube`/`tesseract` built recursively via `extrude` |
| Renderer + UI | `src/main.ts` | Three.js scene setup, all DOM controls, axis rendering, depth coloring, image-upload wiring, dimension-jump buttons |
| Image outline extraction | `src/imageOutline.ts` | Sobel edge detection → Otsu threshold → dilate → largest connected component → Moore-neighbor boundary trace → Douglas-Peucker simplify → normalized `Shape` |
| Dev server config | `.claude/launch.json` | Vite dev server, port 5173 (note: `preview_start` name-lookup was flaky mid-session — direct `npm run dev` via Bash + `preview_start {url}` was the reliable path) |
| Entry point | `index.html`, `src/style.css` | Minimal Vite scaffold, dark theme |

## How it works
- **Rotation**: `rotationMatrix(n, i, j, theta)` builds an N×N identity matrix with a standard 2D rotation embedded at axes i,j. This is the *only* valid way to rotate in N dimensions using ordinary (circular) rotation — used identically for all axis pairs including any pair involving w.
- **Projection**: drops the highest-indexed axis. Perspective mode scales remaining axes by `distance / (distance - w)` so higher values on the dropped axis appear "closer." Used for 4D→3D display (all lower dimensions render natively in Three.js without needing further projection).
- **Extrusion**: Cartesian product with a line segment — duplicate the shape at ±half-length along the new axis, connect corresponding vertices. This is the same construction that builds a cube from a square, generalized to any starting dimension.
- **Depth coloring**: before the 4D→3D projection drops the w-axis, each vertex's w-value is captured and used to interpolate an edge color between a "far" and "near" color — gives a visual depth cue for the axis that's about to disappear.
- **Image outline extraction**: grayscale → 3×3 box blur (kills JPEG noise) → Sobel gradient magnitude → Otsu auto-threshold on the magnitude → 1px dilation (closes small gaps from compression artifacts) → largest connected component (isolates the main subject, discards noise) → Moore-neighbor boundary trace (ordered contour) → Douglas-Peucker simplification (reduces to ~24 key node points) → normalize to centered unit-scale coordinates.

## Why it's built this way
- **Edge-detection over brightness-threshold for image outlines** [2026-08]: the original brightness-threshold + "border pixels = background" heuristic worked on clean synthetic test images but produced garbage on a real JPEG photo (lighting gradients + compression noise confused the global threshold, largest-component picked a noise artifact). Switched to Sobel edge magnitude, which finds the actual outline directly regardless of overall brightness/lighting. — Rejected: kept the original heuristic and just special-cased "assume the subject is the darkest/lightest region," which doesn't generalize to arbitrary photos.
- **Extrusion (Cartesian product) over "inverse projection" for going up a dimension** [2026-08]: projection is inherently lossy (many 4D shapes cast the same 3D shadow), so there's no way to recover a unique higher-dimensional shape by reversing it. Extrusion is a separate, well-defined, deterministic construction (same one that builds a cube from a square) — used instead. — Rejected: inventing an arbitrary per-object depth rule (e.g. "z = pixel brightness") to fake a higher-dimensional extension; this would produce a shape with no principled meaning.
- **Uploaded images always treated as 2D input (Option A), no depth estimation (Option B)** [2026-08]: a flat image genuinely contains no depth information; claiming otherwise requires either an invented rule (arbitrary) or an ML monocular-depth-estimation model (real but only an estimate, and pulls in a model dependency + likely a backend). Chose the honest, deterministic, purely client-side option for v1. — Rejected: ML depth estimation, deferred as a possible distinct future feature, not silently folded into the current pipeline.
- **App's "4D" is spatial, not spacetime/time** [2026-08]: all rotation math uses ordinary circular rotation identically across every axis pair, including any pair involving w. This is only valid if w is a spatial axis — real spacetime rotations (Lorentz boosts) are hyperbolic, not circular, and time carries the opposite metric sign from space. Explicitly scoped out; not built. — Rejected: describing the tool as modeling "time as the 4th dimension," which would be physically inaccurate given the actual math implemented.
- **General-purpose geometry tool over astronomy-specific product** [2026-08]: repo is named "Astronomy" and was originally scoped around astronomy open-source research (orbital mechanics, astrophotography, etc. — see session 1 history for the full landscape survey), but the user pivoted to building a higher-dimensional geometry/dimension visualizer instead. The repo name is now a mismatch with the actual project; not renamed yet.

# Viewer — Operational Context

> Domain: viewer
> Updated: 2026-08-26 (session 2 end)
> Staleness threshold: 14 days

## RESUME FROM HERE
Last session: 2026-08-26
What was done:
- Renamed the repo: GitHub `isanthoshgandhi/Astronomy` → `isanthoshgandhi/Science`, local folder `D:\Claude\Astronomy` → `D:\Claude\Science`, git remote URL updated to match. No code changes.

Previous session (2026-08-18):
- Scoped and built an N-dimensional (1D–4D) geometry viewer from scratch: Vite + TypeScript + Three.js
- Core engine (`ndim.ts`): rotation matrices for any axis-pair plane, N→N-1 projection (perspective/orthographic), N→N+1 extrusion (prism/Cartesian-product construction)
- Renderer (`main.ts`): shape picker (0D–4D presets), dynamic rotation-plane picker per dimension, auto-rotate + manual angle slider, free camera orbit (OrbitControls), colored/labeled X/Y/Z/W axis reference lines, depth-based edge coloring (colors by the hidden w-coordinate before it's projected away)
- Image-to-shape pipeline (`imageOutline.ts`): upload an image → extract a 2D outline as node points → feed into the same extrude/project engine. Initial version (brightness threshold + border-is-background heuristic) failed on a real JPEG photo (produced a garbage 5-point sliver). Rebuilt on Sobel edge-detection + Otsu threshold + dilation + largest-connected-component + Moore-neighbor boundary trace + Douglas-Peucker simplification — verified working on both clean synthetic shapes and noisy/gradient/JPEG-compressed test images
- Direct dimension-jump buttons (1D/2D/3D/4D) for the custom image-derived shape, each computed fresh from the original 2D outline (not compounding extrusions)
- View-angle metadata tag (Front/Side/Back/3-4/Top/Other) captured at upload time, shown in the shape label

Current state: App is fully functional and manually verified end-to-end (type-checks clean, zero console errors through repeated test sequences). Dev server runs via `npm run dev` on port 5173. Source is committed (2 commits on `main`, pushed to `isanthoshgandhi/Science`).

Open bugs: none currently open. (Earlier bug — image extraction producing garbage on real photos — was root-caused and fixed this session by switching to edge-detection.)

Next action: User asked for node points to land on anatomical joints (elbows/knees/shoulders) when extracting a human-figure outline. Two paths were presented but not decided:
(a) tune Douglas-Peucker to bias more toward high-curvature points (cheap, works for any shape, not joint-aware)
(b) add real pose-estimation (e.g. MediaPipe/OpenPose) — separate feature, human-figure-specific only, needs a model dependency

Do NOT:
- Don't reintroduce the brightness-threshold + border-heuristic binarization — confirmed broken on real photos with lighting gradients
- Don't claim the app's "4D" represents physical time/spacetime — it's a spatial 4th dimension only, using circular rotation math; a true spacetime mode would need hyperbolic (Lorentz) rotation, not built
- Don't test file-upload via "Choose File" click in the sandboxed Claude Browser pane — native OS dialogs don't work there; test in a real browser at localhost:5173, or inject test files via JS (`DataTransfer` + dispatched `change` event) when working in the sandbox

## Current Status
Working local dev build, no deployment, no git history, no tests, no CI.

## Next Tasks (in order)
1. Decide joint-detection approach (see above) — waiting on user

## Known Issues / Open Questions
- No automated tests exist (manual browser verification only)
- No deployment target chosen yet (static site — could go on Vercel/GitHub Pages easily, not discussed)
- Extraction can produce slightly more points than ideal on simple shapes (e.g. a clean diamond → 7 points instead of 4) due to rasterization staircase artifacts — minor, not blocking

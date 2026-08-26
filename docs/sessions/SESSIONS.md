# Sessions Log
> Append only. One entry per session. Include timing always.

## 2026-08-18 Session 1
**Start:** (unrecorded, session start not timestamped)  **End:** ~current  **Duration:** unknown (long session, many exchanges)
**Gap since last session:** N/A — first session
**Domain:** viewer
**What was done:**
- Created public GitHub repo `isanthoshgandhi/Astronomy`
- Surveyed the open-source astronomy landscape broadly (orbital mechanics, N-body sim, cosmology, data pipelines, FITS/spectroscopy, planetarium/telescope control, radio astronomy+ML, citizen science) and ranked product potential — astrophotography app scored highest, but user pivoted away from astronomy entirely
- Pivoted scope to a general higher-dimensional (1D–4D) geometry viewer after user proposed a "dimension simulator" concept
- Scaffolded a Vite + TypeScript + Three.js project locally at `D:\Claude\Astronomy`
- Built `ndim.ts` (rotation/projection/extrusion math engine) and `main.ts` (Three.js renderer + UI)
- Added rotation-plane picker, live angle display, manual slider, camera orbit controls
- Added 1D/2D shapes and colored/labeled X/Y/Z/W axis reference lines
- Added depth-based edge coloring (colors by hidden w-coordinate pre-projection)
- Built `imageOutline.ts`: image upload → 2D outline extraction → feeds into the same engine
- Found and fixed a real bug: brightness-threshold extraction produced garbage on a real JPEG photo; replaced with Sobel edge-detection pipeline, verified on noisy/gradient synthetic test
- Added view-angle metadata capture and direct-jump 1D/2D/3D/4D buttons for custom shapes
- Clarified for user that the app's "4D" is spatial only, not physics spacetime/time
**Issues hit:**
- "Choose File" doesn't work in the sandboxed Claude Browser pane (native OS dialogs unsupported there) — not a code bug, real browser required for actual uploads
- Image extraction quality bug on real photos — root-caused (brightness+border heuristic fails on lighting gradients) and fixed (edge-detection)
- A few transient Vite 500 errors from file-save races during rapid edits — self-resolved on reload, not real bugs
**Decisions made:**
- Extrusion (Cartesian product) chosen over "inverse projection" for going up a dimension — see viewer-ref.md
- Images always treated as 2D input (Option A), no ML depth estimation in v1 — see viewer-ref.md
- Edge-detection over brightness-threshold for image binarization — see viewer-ref.md
**Next:** Decide joint-detection approach for image outlines (curvature tuning vs. pose-estimation ML) — not yet decided. Then commit source code to git (currently zero commits).

## 2026-08-26 Session 2
**Start:** (unrecorded)  **End:** ~current  **Duration:** ~20 min
**Gap since last session:** 8 days
**Domain:** viewer
**What was done:**
- Renamed GitHub repo `isanthoshgandhi/Astronomy` → `isanthoshgandhi/Science` (via `gh repo rename`)
- Renamed local folder `D:\Claude\Astronomy` → `D:\Claude\Science` (PowerShell `Rename-Item`, after `mv` failed with a resource-busy error from Bash's cwd still being inside the folder)
- Updated git remote URL to the new repo name
- Updated `docs/context/pointers.md` repo-name references
- Corrected stale "zero git commits" claims in `pointers.md` / `viewer.md` — repo actually has 2 commits on `main`, already pushed
- Updated global memory files (`astronomy_dimension_viewer.md`, `MEMORY.md`) to point at the new name/path
**Issues hit:**
- `mv` failed with "Device or resource busy" because the Bash shell's working directory was inside the folder being renamed — fixed by `cd`-ing out first, then used PowerShell `Rename-Item` successfully
**Decisions made:**
- None (pure rename/housekeeping session, no product decisions)
**Next:** Decide joint-detection approach for image outlines (curvature-bias tuning vs. pose-estimation ML) — carried over from session 1, still open

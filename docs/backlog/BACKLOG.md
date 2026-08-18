# Backlog

## Priority: Next
- Decide joint-detection approach for image outlines: (a) tune Douglas-Peucker curvature bias [cheap, generic] vs (b) real pose-estimation ML model [human-figure-specific, new dependency] — user has not chosen yet
- Commit source code to git — repo currently has zero commits, entire working tree untracked

## Domain: viewer
- No automated tests exist — all verification has been manual (browser + console checks)
- No deployment target chosen (static site, likely Vercel or GitHub Pages if wanted)
- Extraction produces slightly more points than ideal on simple convex shapes due to rasterization staircase artifacts (e.g. diamond → 7 pts vs ideal 4) — minor, cosmetic

## Deferred
- Monocular depth estimation (Option B) for treating a single photo as pseudo-3D input — deferred, needs an ML model dependency and likely a backend, not folded into current pipeline
- True spacetime/time-as-4th-dimension mode (Lorentz/hyperbolic rotation instead of circular) — explicitly out of scope for current app, would be a materially different math module if ever wanted

## Decided: Do Not Do
- Do not reintroduce brightness-threshold + border-is-background image binarization — confirmed broken on real photos with lighting gradients (fixed 2026-08 via edge-detection)
- Do not describe the app's "4D" as modeling physical time — it's a spatial 4th dimension only; would be inaccurate given the circular-rotation math actually implemented

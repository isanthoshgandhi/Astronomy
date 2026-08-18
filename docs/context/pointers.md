# Astronomy (Dimension Viewer) — Session Pointers

> Read this file FIRST on every session.
> Pick your domain. Load ONLY the 2–3 files listed. Never load everything.

## QUICK RESUME
Last session: 2026-08-18
Gap since last session: N/A — first recorded session
Where we left off: Built a working N-dimensional shape viewer (1D–4D) with image-outline extraction feeding the same rotate/extrude/project engine. Everything works end-to-end and is verified, but the repo has zero git commits — all code is untracked in the working directory.
Next action: Decide joint-detection approach for image outlines (curvature-bias tuning vs. real pose-estimation ML), then commit the source code to git (currently nothing is committed).

---

## Domain: viewer
*The N-dimensional geometry viewer app — the actual product being built. Despite the repo/GitHub name "Astronomy," this is NOT an astronomy project; scope pivoted early in session 1.*

Load:
1. `docs/context/viewer.md` — resume state, next tasks
2. `docs/context/viewer-ref.md` — what exists, where it lives, how it works, why
3. `docs/backlog/BACKLOG.md` — pending work (skim relevant section only)

Skip: sessions history, changelog (none yet)

---

## What NOT to load
| File | Why skip |
|---|---|
| `docs/sessions/SESSIONS.md` | Historical logs — only if debugging a specific past session |
| `~/.claude/knowledge/` | Long-term store — only if gap > 60 days |

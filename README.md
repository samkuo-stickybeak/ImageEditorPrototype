# SB-496 throwaway image editor prototype

**Live demo:** https://samkuo-stickybeak.github.io/ImageEditorPrototype/

Client-side discovery demo for [SB-496](https://linear.app/stickybeak/issue/SB-496/app-discovery-image-editing-approach). **Not** production code.

## Approach

**A — `react-easy-crop`**: crop UI with zoom + rotation props; export is app-owned canvas (`src/cropImage.ts`). Region blur spike uses Canvas2D (`src/regionBlur.ts`) + CSS live preview — **not** a product blur pane.

## Current slice

Done:

- Local upload (PNG/JPG)
- Crop freeform + presets `1:1` / `4:3` / `16:9`（freeform: **corner-handle resize** via controlled `cropSize` + pan compensation）
- Rotate ±90°
- Zoom as crop-internal slider (`zoom` → `croppedAreaPixels`)
- **Edit panes** → Crop vs Zoom & rotate tabs (shared draft state; Crop locks zoom: scroll / pinch / slider)
- **Reset** → session entry baseline (single baseline, not edit stack)
- **Apply** → **joint** path: `getCroppedImg(baseline, croppedAreaPixels, rotation)` (rotate then extract crop in one pass); destructive bake-in; output **PNG or JPEG matching source**; becomes new media asset; shows export ms
- **Cancel** → discard unapplied changes (no confirm modal); media asset unchanged
- **Re-edit** → opens from current asset; Reset baseline = that entry version
- **Transform order lab** → crop→rotate vs rotate→crop vs **joint**; fixed **top-left** 50% +90°; joint crop rect in rotated space (= Apply contract); zoom not in matrix
- **Blur spike (A)** — see below

### Blur spike（Approach A）

| Piece | Behaviour |
|-------|-----------|
| Placement | Draggable fixed-size square (~40% of shorter side); no resize in this spike |
| Live preview | CSS clip + `filter: blur` while dragging（approx; GPU-cheap） |
| Bake-in | **Run region blur bake-in** → Canvas2D `ctx.filter` + clip composite → blob |
| Output format | **PNG or JPEG matching source**（same rule as Apply） |
| vs Apply | Lab-only — does **not** write into the media asset; Apply still crop+rotate only |
| Fabric (B) | Deferred unless A fails on ~6000² |

Code: `src/regionBlur.ts`, `src/components/BlurLab.tsx`, `src/components/BlurRegionPicker.tsx`.

## Run

```bash
npm install
npm run fixture   # optional: writes public/fixtures/stress-6000.png (~6000×6000)
npm run dev
```

Open the printed URL, upload any image (or the stress fixture). For blur: drag the square, then **Run region blur bake-in**.


## Session semantics (prototype)

| Action | Behaviour |
|--------|-----------|
| Reset | Clear draft controls; image stays session baseline |
| Apply | **joint** — `getCroppedImg` with live `croppedAreaPixels` + `rotation` (one pass: rotate then extract crop) → new asset (mime matches source); close editor. Not sequential crop→rotate / rotate→crop |
| Cancel | Discard draft; leave current asset as-is (no modal) |
| Re-edit | Baseline = current asset |
| Blur spike | Lab-only bake-in on current asset / baseline; does **not** change media asset |

## Notes

- **Zoom geometry vs UI panes:** Export-wise, zoom is **not** a separate post-crop scale — it only changes which source pixels land in `croppedAreaPixels` (crop geometry; see accompanying `RECOMMENDATION.md` §4). The **Crop** / **Zoom & rotate** tabs are **UI-only**: same shared draft (`crop` / `zoom` / `rotation` / aspect); switching panes remembers image state; Crop pane merely hides/locks zoom controls (scroll / pinch / slider).
- Object URLs are revoked on replace / unmount.
- Transform-order + blur spike + large-image timings: accompanying `RECOMMENDATION.md` §§4–6.
- Shared mime helper: `exportMimeFromSource` in `src/utils.ts`.

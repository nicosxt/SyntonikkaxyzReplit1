# Small Worlds | 3D interaction & art direction spec

**Syntonikka · v1.0 · Reference project: [Gramarcy Garden](https://syntonikka.xyz/gramarcyhydroponics)**

The scene should read like a tiny, inhabited place before anyone touches it. On tap, the camera brings one detail closer and the interface explains it. A tap on open space gives the whole world back.

## Brief to paste into another project

> Adapt this spec to the new subject. First show me still mockups in portrait and landscape, including a selected-object view. Wait for approval before coding or animating. Use an orthographic miniature, warm pastel architecture, cool shaded faces, soft baked contact shadows and lightweight atmospheric gradients. Keep the scene full-bleed. Place Swiss typography on translucent floating glass, outside the focal area. Let me explore freely. Select only on click or tap. Draw a white halo immediately, ease the camera toward the object, then float the information panels up one by one. Tap away to clear and return. Keep motion interruptible, respect reduced motion and stop rendering when idle. Preserve the actual state of each object. Use the timings and test cases below; adapt the palette, scale and framing to the subject.

**Keep:** the relationship between scene, camera, feedback and information. **Adapt:** the subject, props, exact palette, data fields and zoom distances. The values below are reference implementation settings unless marked as a target or test.

## Art direction

| Decision | How to apply it |
|---|---|
| A miniature with a clear silhouette | Start with an orthographic three-quarter view. Compose a floor, framing planes and one hero subject. Keep edges gently rounded. Check the silhouette at phone size before adding detail. |
| Monument Valley-inspired color | Give adjacent faces different temperatures. Use a lavender side plane, a peach rear plane and pale cream objects. Keep the most distinctive accent for the subject. |
| A lived-in place | Add one quiet sign of life. In the garden, a gray cat rests until a floor tap sends it walking. In a different world, choose a behavior that belongs there. Avoid perpetual movement competing with the focal point. |
| Honest object states | Model differences through silhouette, angle, scale and stage. Grow forms out of the local surface normal rather than global up. A seed has no leaves. A mature illustration can explain its future without falsifying its present. |
| Depth without clutter | Use three layers: distant painted sky and clouds, a grounded 3D scene, then floating UI. Let soft gradients separate them. Avoid heavy outlines, pure black shadows and full-screen bloom. |

### Color tokens

These are authored inputs, not sampled final pixels. Bake, transparency and sky overlays change the final appearance.

| Role | Reference values | Use |
|---|---|---|
| Warm whites | `#FFFBF5` milk · `#FFF5EB` ivory | Hero objects and trim |
| Warm planes | `#FFC7BB` peach · `#FFB999` blush · `#E8A8A0` rose | Back wall, accents and base |
| Cool planes | `#CBBCE8` lavender · `#403956` slate | Side wall and deepest material details |
| Living accent | `#659B46` leaf | Small, recognizable points of interest |
| Day | `#7499B9` sky base · `#A6DAFE` window · `#FFEFD8` sunlight | Cool distance, warm illumination |
| Dusk and night | `#FF9B61` sunset · `#303966` window · `#BDB9FF` ambient · `#FFDA99` lamps | Warm local lights against violet surroundings |
| Interface | `#FFFFFF` type · `#233659` deep blue base · `#22345444` text shadow | Add contrast behind text rather than outlining every glyph |

## Camera and interaction contract

| State | Behavior |
|---|---|
| Overview | Fit the whole miniature with breathing room. Let the canvas extend behind the UI. Never clip the model to a card. Save the home camera position, target and zoom. |
| Explore | Drag to orbit, pinch or scroll to zoom. A drag must not become a selection on release. Hover may signal interactivity but never selects, opens details or moves the camera. |
| Inspect collection | Move to a front-facing, readable framing. Allow zoom and pan. Project labels from actual 3D anchors on every view change. Show only populated items. Omit empty slots, placeholder tags and redundant headings. |
| Select | Click or tap a model or its label. Update one active ID, ring, camera target, text and art together. Frame the visible face, offset from glass panels. Garden zoom goals: 4.2 for sprouts, 3.55 for seed containers. Refit these for the new geometry. |
| Switch | Start from the current interpolated pose. Cancel the previous flight and reveal. Replace the content in a single detail layout. Never stack outgoing and incoming copies. |
| Clear | Tap noninteractive space to remove the ring, fade the details and return to the original view. Keep navigation available. Exclude controls and drags from click-away handling. |
| Touch response | Give flexible parts a small, local deflection and let them settle. Keep this feedback independent of selection. Direct camera manipulation takes priority over an automated flight. |

**Framing test:** the subject should get larger without disappearing under its own description. If a small screen forces a tradeoff, move the information first and reduce the zoom second.

## Motion score

One tap starts a single overlapping sequence. Feedback begins immediately; the last panel settles at **1,390 ms**. Do not wait for the camera to finish before revealing the UI.

| Start | Duration | Layer | Action |
|---:|---:|---|---|
| 0 ms | 780 ms | Selection | Grow the ring from zero to full size and fade it in. |
| 0 ms | 1,260 ms | Camera | Travel toward the selected face. Ease position, aim and zoom together. |
| 0 ms | 630 ms | Contrast layer | Fade in a directional scrim behind the reading area. |
| 140 ms | 780 ms | Primary card | Introduce identity and illustration. |
| 330 ms | 780 ms | Detail A | Reveal the most useful measurement. |
| 485 ms | 780 ms | Detail B | Reveal the supporting measurement. |
| 610 ms | 780 ms | Navigation | Reveal the next actions. |

### Curves and transforms

- **Panel entrance:** opacity 0 → 1, translateY 18 px → 0, scale 0.965 → 1. Use `cubic-bezier(0.23, 1, 0.32, 1)` with backwards fill so delayed cards never flash.
- **Dismissal:** fade to zero, move down 10 px and scale to 0.98 over 420 ms. Disable pointer events immediately. Return the camera over 1,260 ms in parallel.
- **Camera:** for normalized time t, use quintic smootherstep `u = t³(10 − 15t + 6t²)`. Interpolate aim and viewing direction, preserving camera distance. Use geometric zoom `z = z0 × (z1 / z0)^u` to avoid a sudden change in perceived speed.
- **Collection transition:** 1,260 ms with `t²(3 − 2t)`. Fade the map over 555 ms and reveal anchored labels over 645 ms once aligned.
- **Selection ring:** cubic ease-out `a = 1 − (1 − t)³`, opacity `min(1, 1.4a)`. Use a 256 px white radial mask: transparent center, 10% opacity at 54% radius, bright rim at 65–68%, 11% at 78%, transparent edge. Keep the object visible inside the ring.
- **Buttons:** hover scale 1.025 on hover-capable devices, excluding anchored labels. Press scale 0.955 over 255 ms. Release scale over 510 ms; background 495 ms; opacity 450 ms.
- **Reduced motion:** jump directly to the final pose and visible state. Remove stagger, scale, travel and delayed hiding. Selection and keyboard focus must remain obvious.

## Floating UI and typography

Use PP Neue Montreal at weight 300, or a similar Swiss grotesk. Let size, spacing and alignment establish hierarchy. Keep the title short, then give the project one plain-language sentence.

| Element | Size | Detail |
|---|---|---|
| Project title | 29–62 px | 1.12 line height, −0.035em tracking |
| Object title | 22–38 px | 1.08 line height, −0.025em tracking |
| Body | 14–20 px | 1.24 line height |
| Key number | 38–78 px | Align units on the baseline |
| Panel group | 6–13 px gap | One wide identity panel, two supporting panels, then navigation |

```css
.glass {
  background: linear-gradient(130deg, #ffffff27, #afb3cd16), #334a6526;
  backdrop-filter: blur(10px) saturate(120%);
  -webkit-backdrop-filter: blur(10px) saturate(120%);
  border-radius: clamp(22px, 2.65vw, 46px);
  box-shadow: inset 0 1px 1px #ffffff52,
              inset 1px 0 1px #ffffff15,
              0 8px 25px #242a4b0d;
  color: white;
  text-shadow: 0 1px 5px #22345444;
}
```

- **Landscape:** start with roughly 55vw for the scene and 38vw for details, separated by 2vw. Cap the reading column at 570 px. Fade a blue scrim toward the text side, leaving the subject clear.
- **Portrait:** reserve the middle for the subject. Put contrast behind top and bottom UI only. In collection mode, keep the lower index within 34dvh and let its contents scroll if needed.
- **Artwork:** give illustration and text independent grid cells. The reference reserves 46% for the image. Use transparent art, intrinsic proportions and `object-fit: contain`. Test the longest name, not just the shortest.
- **Accessibility target:** maintain 4.5:1 contrast for normal text, visible keyboard focus and 44 px touch areas where possible. Provide a darker translucent fallback when backdrop blur is unavailable.

## Lighting and performance

**Bake the expensive work.** Time of day can change without running a lighting simulation. Keep the atmosphere responsive while the renderer rests.

1. Bake directional light, ambient fill and proximity-based occlusion into day and night vertex colors offline. Keep contact shading strongest at seams and feet. Preserve more blue in occluded areas so shadows stay cool.
2. Merge static geometry by material and visibility group. Keep moving objects, selectable anchors and removable walls independent. Store indexed geometry with quantized positions, byte RGB palettes and compression.
3. Draw the baked scene with unlit vertex-color materials. Blend the two palettes only when the daylight value changes. The garden rounds to 32 intervals and skips unchanged steps. Use local solar time only when relevant.
4. Fake soft shadows with small radial textures and lamp glow with additive sprites. Use a painted WebP sky plus transparent gradients for haze and sunset. Avoid runtime shadow maps, real-time AO, volumetric ray marching and bloom passes.
5. Cap device pixel ratio at 1.5 as a starting point. Coalesce input into one scheduled frame. Render on load, resize, interaction, palette changes and active animation. Stop requesting frames at rest. Animate UI transforms and opacity rather than blur or layout.
6. Re-bake after geometry or lighting changes. Recheck contact shadows and hit targets after moving objects. Profile on a phone before adding effects.

### Reference asset sizes

Approximate local sizes, not a network benchmark or total page weight. Use them as starting budgets for a similarly sized scene.

| Asset | Footprint |
|---|---:|
| Compressed room and baked palettes | 308 KiB |
| Animated cat GLB | 724 KiB |
| Houseplant GLB | 72 KiB |
| Sky WebP | 72 KiB |
| Entire garden public asset folder, including alternate artwork | 2.1 MiB |

## Release checklist

- [ ] Approve portrait and landscape stills before building motion. Compare overview, focus and collection states in both orientations.
- [ ] Test at 390 × 844, 844 × 390 and desktop. Check the whole model, longest name, large numbers, transparent art and screen edges.
- [ ] Hover without selecting. Drag without clicking. Tap a visible object and verify that its ring, label, camera and content agree.
- [ ] Switch objects five times before the first flight ends. Only the final object may own a title, image and halo.
- [ ] Tap away mid-flight. Confirm the original framing returns and invisible panels cannot intercept taps.
- [ ] Pan and zoom the collection. Labels stay attached, do not obscure one another and never identify nonexistent objects.
- [ ] Check noon, dusk and night for legibility, contact shadows and believable warmth. Verify reduced motion and keyboard access.
- [ ] Inspect a performance trace after settling. No continuous scene render loop, dynamic lights or real-time shadow passes. Measure transferred bytes separately from disk size.

## Implementation map

For a developer with the original repository: the UI lives in `client/src/pages/gardyn.css` and `Gardyn.tsx`; camera, gestures and selection in `GardenRoom.tsx`; object behavior in `gardenLife.ts` and `seedling.ts`; the offline bake in `scripts/bake-garden.ts`; palette loading in `client/src/pages/roomLighting.ts`. The spec is designed to work without these files.

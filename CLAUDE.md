# Regal Configurator — CLAUDE.md

A browser-based 3D configurator for modular shelving systems. The user defines
a frame (height/depth/board thickness), one or more vertical sections, the
shelves inside each section, and storage boxes that sit on those shelves (or on
the section's floor). A side panel drives every parameter through a numeric
form; the right pane renders the result live in a 3D viewport.

This file is the orientation doc for future Claude Code sessions on this repo.

## Tech stack

- **Next.js 16.2.6** App Router, Turbopack dev server, React 19.2.4.
- **Tailwind CSS v4** (PostCSS, `@theme inline` tokens in [app/globals.css](app/globals.css)).
- **shadcn/ui** style `radix-nova`, base library `radix`, baseColor `neutral`,
  configured in [components.json](components.json). UI primitives live in
  `components/ui/*` and are owned by the repo.
- **React Three Fiber 9** + **drei 10** + **three.js 0.184** for the 3D scene.
- **zustand 5** for client state. The whole configurator lives in one store —
  no Server Components, no server actions, no persistence yet.
- **next-themes** for the dark/light toggle (default `dark`, follows system).
- **lucide-react** for icons, **react-hook-form + zod** are installed but not
  yet wired (inputs write straight to the store).

The project was scaffolded with `create-next-app@latest` (TypeScript, Tailwind,
App Router, no `src/` dir, import alias `@/*`). pnpm is the package manager;
`pnpm-workspace.yaml` whitelists `sharp` and `unrs-resolver` build scripts.

## Dev commands

```bash
pnpm dev      # next dev (Turbopack) on http://localhost:3000
pnpm build    # production build
pnpm start    # production server
pnpm lint     # eslint
pnpm exec tsc --noEmit   # standalone typecheck (no test runner set up)
```

There is no test suite. Verify UI changes by running `pnpm dev` and exercising
the configurator manually (or via the Playwright MCP).

## File layout

```
app/
  layout.tsx          Root layout. Geist fonts, ThemeProvider, suppressHydrationWarning.
  page.tsx            Two-pane shell: sidebar (left) + 3D viewport (right).
  globals.css         Tailwind v4 + shadcn tokens. Literal Geist font names in @theme inline.
components/
  scene-3d.tsx        R3F Canvas. Frame, shelves, boxes, lights, OrbitControls. Theme-aware.
  sections-editor.tsx Tabs of sections; each shows shelf + box rows and edit controls.
  frame-controls.tsx  Frame height/depth/board-thickness + material select (single row).
  num-input.tsx       Small numeric Input wrapper used everywhere.
  theme-provider.tsx  next-themes wrapper.
  theme-toggle.tsx    Sun/Moon button (top-right of sidebar).
  ui/*                shadcn primitives (button, card, input, label, select, tabs,
                      table, badge, scroll-area, separator, sonner, tooltip-less).
lib/
  store.ts            zustand store — frame, sections, shelves, boxes, selection.
  types.ts            Frame / Section / Shelf / Box types, MATERIALS, BOX_COLORS.
  utils.ts            cn() helper.
```

## State model — `lib/store.ts`

One store drives everything. Shape:

```ts
{
  frame:    { height, depth, boardThickness }       // millimetres
  material: MaterialId                              // oak | walnut | white | black | steel
  sections: Section[]   // { id, width }            // width in mm
  shelves:  Shelf[]     // { id, sectionId, yPosition, thickness }
  boxes:    Box[]       // { id, shelfId, width, height, depth, offsetX, color, label }
  selected: { kind: "section"|"shelf"|"box", id } | null
  activeSectionId: string | null                    // which tab is active
}
```

Actions: `setFrame`, `setMaterial`, `addSection`/`updateSection`/`removeSection`,
`addShelf`/`updateShelf`/`removeShelf`, `addBox`/`updateBox`/`removeBox`,
`setSelected`, `setActiveSection`, `reset`.

Important behaviours:

- **Cascading delete** — `removeSection` also drops its shelves *and* the boxes
  on those shelves; `removeShelf` drops the shelf's boxes.
- **`setSelected` switches tabs** — when you select something, the store
  derives the parent section and updates `activeSectionId` in the same
  transaction. The 3D click → tab switch is one action, not a chain of effects.
- **`addSection` makes the new section active** automatically.

### The floor sentinel

Every section has an implicit floor shelf so the user can drop a box on the
bottom plate without first adding a real shelf. This is encoded by a sentinel
shelf id:

```
shelfId === `floor:${sectionId}`   // box sits on top of the bottom plate
```

The sentinel is **not** stored in `shelves[]`. It is synthesised:
- in [components/sections-editor.tsx](components/sections-editor.tsx) — the
  `SectionPanel` builds `secShelves = [...realShelves, floorShelf]` (real ones
  sorted descending by Y, floor pinned to the bottom of the list to match the
  physical layout).
- in [components/scene-3d.tsx](components/scene-3d.tsx) — when rendering a
  box, if `box.shelfId.startsWith(FLOOR_PREFIX)`, the shelf top Y becomes
  `t` (top of the bottom plate) and the parent section is decoded from the
  suffix.

If you add another data structure that joins boxes to shelves, remember to
handle the `floor:` prefix.

## 3D scene — `components/scene-3d.tsx`

### Coordinate system

Three.js scene units are **metres**. All store values are **millimetres**.
The constant is:

```ts
const MM = 0.001;   // multiply mm values by this before they enter the scene
```

`computeLayout(sections, boardThicknessMm)` returns layout values in metres.
The mm→m conversion happens inside `computeLayout`; everything downstream
treats `layout.leftX`, `layout.centerX`, `layout.width`, `totalWidth`,
`frameH`, `frameD`, `t`, `shelfTopY` etc. as metres. **Do not** combine raw
store values (mm) with layout values (m) — that bug shipped once and produced
a 1.2-km-wide shelf.

### Parts rendered

- Bottom plate, top plate, thin back panel (all span `totalWidth × frameD`).
- One vertical board per section's left edge plus one for the rightmost
  section's right edge — these are the section dividers / side walls.
- One shelf board per `Shelf`, sized to the section's inner width.
- One box per `Box`, sitting on its shelf (or on the floor sentinel).

The frame parts use the selected `MATERIALS[material]` (oak/walnut/white/black/
steel — color + roughness + metalness on `meshStandardMaterial`). Box material
is `meshStandardMaterial` with `toneMapped={false}` so the rendered color
matches the swatch hex closely.

### Selection highlight

Selection uses drei `<Edges color="#7dd3fc" lineWidth={2.5} scale={1.01} />`
inside the selected mesh — not emissive. **Do not** re-introduce an emissive
overlay for selection: it tints the box surface and the user can no longer
read the actual box color.

### Lighting & theme

`Scene3D` reads `useTheme().resolvedTheme` (guarded by a `mounted` flag to
avoid SSR mismatch) and picks `DARK_THEME` or `LIGHT_THEME` palettes covering
canvas background, grid line colors, ambient intensity, and contact-shadow
opacity. Two directional lights + ambient + a `ContactShadows` + an infinite
`Grid`. No HDRI environment — keeps the bundle offline-friendly.

### Click handling

Every selectable mesh has an `onClick` that calls `e.stopPropagation()` then
`setSelected(...)`. The `<Canvas>` has `onPointerMissed={() => setSelected(null)}`
to clear selection on empty-space clicks. Vertical dividers select their
section.

## UI patterns

- **One sidebar scroll.** The aside is `flex flex-col` with a `shrink-0`
  header and a single `overflow-y-auto` wrapper containing `FrameControls`
  and `SectionsEditor`. The cards inside do **not** scroll — adding nested
  scroll containers will reintroduce the “double scroll bar” issue.
- **Tab triggers scroll horizontally.** `TabsList` is `inline-flex w-max`
  inside an `overflow-x-auto overflow-y-hidden` container. Don't switch to
  `flex-wrap` — with many sections the last row stretches and looks broken.
- **Numeric input** goes through `<NumInput>`, which uses `valueAsNumber` and
  guards against `NaN`. Always set sensible `min` / `max` — clamping happens
  in the consuming `updateX` call.
- **Selection visual.** In the sidebar, the matching row gets `ring-2
  ring-primary/70` and is scrolled into view via a `useEffect` on `selected`
  with a per-row ref map.
- **Theme toggle** is the only place that reads `resolvedTheme` directly in
  UI code. Other components use Tailwind tokens (`bg-background`, `text-foreground`,
  `border-border`, etc.) and re-render automatically when the `dark` class
  toggles on `<html>`.

## Known limits & sensible follow-ups

These are intentional MVP gaps — good seeds for the next iterations:

1. **No persistence.** Page refresh = seed data. Add `zustand/middleware`
   `persist` (`localStorage`) for a quick win, or a server-backed store if
   accounts come in later.
2. **No validation beyond clamping.** A box with `offsetX + width > sectionWidth`
   will render off the side. RHF + zod are installed; wire them in on the
   row inputs.
3. **No drag in 3D.** drei's `<TransformControls>` would let users grab a
   box / shelf and move it. Right now everything is driven from the table.
4. **Single material for the whole frame.** Per-section / per-shelf material
   would mean expanding the Frame model and the scene to read material per
   board.
5. **Box material is one fixed look** (slightly diffuse plastic). Material
   options for boxes (matte / glossy / metal / cardboard) would mirror the
   frame material picker.
6. **No export.** No "save preset", no JSON export, no measurements summary,
   no STL/glTF download. The store is the source of truth — serialising it
   is a few lines.
7. **No collision / overlap checks** when placing shelves or boxes.
8. **Camera framing is static.** It would be nice to refit the camera when
   the frame size or section count changes — currently the user has to
   re-orbit.
9. **Accessibility passes.** Keyboard navigation through the 3D viewport
   (e.g. tab through selectable parts), aria-live announcements on selection.
10. **`activeSectionId` survives `reset()`** as the first seeded section —
    verify this stays correct if seed data ever changes.

## Gotchas / things that bit us

- **mm vs m mixing** in the 3D scene (see "Coordinate system" above).
- **`shadcn init` font self-reference.** `globals.css` originally had
  `--font-sans: var(--font-sans)` (circular) — replaced with literal Geist
  family names because Tailwind v4's `@theme inline` resolves at parse time
  and can't see Next.js's runtime font variable.
- **Emissive highlight washed out box colors.** Switched selection cue to
  `<Edges>` outline; see `components/scene-3d.tsx`.
- **`forceMount` on `TabsContent`** caused layout interference with the
  section panels — removed. The store keeps form values, so unmounting
  inactive tab content is safe.
- **Drei `<Environment preset="city">` fetches an HDRI from a CDN** and was
  removed to keep the scene offline-friendly. The two directional lights are
  enough; revisit if a more photoreal look is needed.

## Conventions

- Imports use `@/*` (alias to repo root).
- Client components carry `"use client"` at the top. The whole UI is client-side
  for now; only `app/layout.tsx` is server.
- Don't add comments that just restate code. Comments are reserved for
  invariants and historical gotchas (this file is where the longer explanations
  live).
- Keep store actions pure and minimal — derive things in selectors / render,
  not in `setX` callbacks. The one exception is `setSelected` which derives
  the parent section so the tab switch and selection update land in the same
  React commit.

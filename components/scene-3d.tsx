"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { Canvas, type ThreeEvent } from "@react-three/fiber";
import {
  OrbitControls,
  ContactShadows,
  Grid,
  PerspectiveCamera,
  Html,
  Edges,
} from "@react-three/drei";
import { useTheme } from "next-themes";
import { useConfigurator, type Selection } from "@/lib/store";
import { MATERIALS, type Box as BoxT } from "@/lib/types";

export const FLOOR_PREFIX = "floor:";

const MM = 0.001;
const HIGHLIGHT = "#7dd3fc";

type SectionLayout = {
  id: string;
  width: number;
  leftX: number;
  centerX: number;
};

function computeLayout(
  sections: { id: string; width: number }[],
  boardThicknessMm: number
) {
  const tM = boardThicknessMm * MM;
  const widthsM = sections.map((s) => s.width * MM);
  const totalInner = widthsM.reduce((a, w) => a + w, 0);
  const totalWidth = totalInner + (sections.length + 1) * tM;
  let cursor = -totalWidth / 2 + tM;
  const layouts: SectionLayout[] = sections.map((s, i) => {
    const w = widthsM[i];
    const leftX = cursor;
    const centerX = cursor + w / 2;
    cursor += w + tM;
    return { id: s.id, width: w, leftX, centerX };
  });
  return { totalWidth, layouts };
}

type BoardProps = {
  position: [number, number, number];
  size: [number, number, number];
  color: string;
  roughness: number;
  metalness: number;
  selected?: boolean;
  onClick?: (e: ThreeEvent<MouseEvent>) => void;
};

function Board({
  position,
  size,
  color,
  roughness,
  metalness,
  selected,
  onClick,
}: BoardProps) {
  return (
    <mesh
      position={position}
      castShadow
      receiveShadow
      onClick={
        onClick
          ? (e) => {
              e.stopPropagation();
              onClick(e);
            }
          : undefined
      }
    >
      <boxGeometry args={size} />
      <meshStandardMaterial
        color={color}
        roughness={roughness}
        metalness={metalness}
      />
      {selected && (
        <Edges color={HIGHLIGHT} lineWidth={2} scale={1.003} threshold={1} />
      )}
    </mesh>
  );
}

function StorageBox({
  box,
  sectionLayout,
  frameDepthM,
  shelfTopY,
  selected,
  onSelect,
}: {
  box: BoxT;
  sectionLayout: SectionLayout;
  frameDepthM: number;
  shelfTopY: number;
  selected: boolean;
  onSelect: () => void;
}) {
  const w = box.width * MM;
  const h = box.height * MM;
  const d = Math.min(box.depth, frameDepthM / MM) * MM;
  const x = sectionLayout.leftX + box.offsetX * MM + w / 2;
  const y = shelfTopY + h / 2;
  return (
    <group position={[x, y, 0]}>
      <mesh
        castShadow
        receiveShadow
        onClick={(e) => {
          e.stopPropagation();
          onSelect();
        }}
      >
        <boxGeometry args={[w, h, d]} />
        <meshStandardMaterial
          color={box.color}
          roughness={0.65}
          metalness={0}
          toneMapped={false}
        />
        {selected && (
          <Edges color={HIGHLIGHT} lineWidth={2.5} scale={1.01} threshold={1} />
        )}
      </mesh>
      {box.label && (
        <Html
          position={[0, h / 2 + 0.04, d / 2 + 0.001]}
          center
          distanceFactor={2.5}
          occlude
          style={{ pointerEvents: "none" }}
        >
          <span className="rounded-md bg-black/70 px-2 py-0.5 text-[10px] font-medium text-white whitespace-nowrap backdrop-blur">
            {box.label}
          </span>
        </Html>
      )}
    </group>
  );
}

function ShelfSystem() {
  const frame = useConfigurator((s) => s.frame);
  const sections = useConfigurator((s) => s.sections);
  const shelves = useConfigurator((s) => s.shelves);
  const boxes = useConfigurator((s) => s.boxes);
  const materialId = useConfigurator((s) => s.material);
  const selected = useConfigurator((s) => s.selected);
  const setSelected = useConfigurator((s) => s.setSelected);

  const material = MATERIALS[materialId];
  const t = frame.boardThickness * MM;
  const frameH = frame.height * MM;
  const frameD = frame.depth * MM;

  const { totalWidth: totalWidthM, layouts } = useMemo(
    () => computeLayout(sections, frame.boardThickness),
    [sections, frame.boardThickness]
  );

  const sectionsById = useMemo(
    () => new Map(layouts.map((l) => [l.id, l])),
    [layouts]
  );
  const shelvesById = useMemo(
    () => new Map(shelves.map((sh) => [sh.id, sh])),
    [shelves]
  );

  const isSel = (
    s: Selection,
    kind: "section" | "shelf" | "box",
    id: string
  ) => !!s && s.kind === kind && s.id === id;

  return (
    <group position={[0, 0, 0]}>
      {/* Bottom plate */}
      <Board
        position={[0, t / 2, 0]}
        size={[totalWidthM, t, frameD]}
        color={material.color}
        roughness={material.roughness}
        metalness={material.metalness}
      />
      {/* Top plate */}
      <Board
        position={[0, frameH - t / 2, 0]}
        size={[totalWidthM, t, frameD]}
        color={material.color}
        roughness={material.roughness}
        metalness={material.metalness}
      />
      {/* Back panel */}
      <Board
        position={[0, frameH / 2, -frameD / 2 + t / 4]}
        size={[totalWidthM, frameH - 2 * t, t / 2]}
        color={material.color}
        roughness={material.roughness}
        metalness={material.metalness}
      />
      {/* Vertical dividers — clickable to select section */}
      {layouts.map((layout, i) => {
        const isFirst = i === 0;
        return (
          <Board
            key={`div-left-${layout.id}`}
            position={[layout.leftX - t / 2, frameH / 2, 0]}
            size={[t, frameH, frameD]}
            color={material.color}
            roughness={material.roughness}
            metalness={material.metalness}
            selected={isSel(selected, "section", layout.id)}
            onClick={() =>
              setSelected({ kind: "section", id: layout.id })
            }
          />
        );
      })}
      {layouts.length > 0 && (
        <Board
          position={[
            layouts[layouts.length - 1].leftX +
              layouts[layouts.length - 1].width +
              t / 2,
            frameH / 2,
            0,
          ]}
          size={[t, frameH, frameD]}
          color={material.color}
          roughness={material.roughness}
          metalness={material.metalness}
          selected={isSel(selected, "section", layouts[layouts.length - 1].id)}
          onClick={() =>
            setSelected({
              kind: "section",
              id: layouts[layouts.length - 1].id,
            })
          }
        />
      )}

      {/* Shelves */}
      {shelves.map((sh) => {
        const layout = sectionsById.get(sh.sectionId);
        if (!layout) return null;
        const shelfT = sh.thickness * MM;
        const shelfBottomY = t + sh.yPosition * MM;
        const shelfCenterY = shelfBottomY + shelfT / 2;
        return (
          <Board
            key={sh.id}
            position={[layout.centerX, shelfCenterY, 0]}
            size={[layout.width, shelfT, frameD]}
            color={material.color}
            roughness={material.roughness}
            metalness={material.metalness}
            selected={isSel(selected, "shelf", sh.id)}
            onClick={() => setSelected({ kind: "shelf", id: sh.id })}
          />
        );
      })}

      {/* Boxes — supports both real shelves and the synthetic floor shelf
          encoded as shelfId="floor:<sectionId>" (sits on the bottom plate). */}
      {boxes.map((bx) => {
        let layout: SectionLayout | undefined;
        let shelfTopY: number;
        if (bx.shelfId.startsWith(FLOOR_PREFIX)) {
          const sectionId = bx.shelfId.slice(FLOOR_PREFIX.length);
          layout = sectionsById.get(sectionId);
          if (!layout) return null;
          shelfTopY = t; // top of bottom plate
        } else {
          const sh = shelvesById.get(bx.shelfId);
          if (!sh) return null;
          layout = sectionsById.get(sh.sectionId);
          if (!layout) return null;
          shelfTopY = t + sh.yPosition * MM + sh.thickness * MM;
        }
        return (
          <StorageBox
            key={bx.id}
            box={bx}
            sectionLayout={layout}
            frameDepthM={frameD}
            shelfTopY={shelfTopY}
            selected={isSel(selected, "box", bx.id)}
            onSelect={() => setSelected({ kind: "box", id: bx.id })}
          />
        );
      })}
    </group>
  );
}

const DARK_THEME = {
  bg: "#0a0a0a",
  gridCell: "#1f1f1f",
  gridSection: "#2a2a2a",
  shadowOpacity: 0.45,
  ambient: 0.35,
};
const LIGHT_THEME = {
  bg: "#f4f4f5",
  gridCell: "#d4d4d8",
  gridSection: "#a1a1aa",
  shadowOpacity: 0.55,
  ambient: 0.55,
};

export function Scene3D() {
  const frame = useConfigurator((s) => s.frame);
  const setSelected = useConfigurator((s) => s.setSelected);
  const frameH = frame.height * MM;

  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const palette =
    mounted && resolvedTheme === "light" ? LIGHT_THEME : DARK_THEME;

  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      gl={{ antialias: true }}
      onPointerMissed={() => setSelected(null)}
    >
      <PerspectiveCamera
        makeDefault
        position={[2.5, frameH * 0.75, 3.2]}
        fov={45}
        near={0.05}
        far={50}
      />
      <color attach="background" args={[palette.bg]} />

      <ambientLight intensity={palette.ambient} />
      <directionalLight
        position={[5, 8, 6]}
        intensity={1.4}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-far={20}
        shadow-camera-left={-5}
        shadow-camera-right={5}
        shadow-camera-top={5}
        shadow-camera-bottom={-5}
      />
      <directionalLight position={[-4, 4, -2]} intensity={0.25} />

      <Suspense fallback={null}>
        <ShelfSystem />
      </Suspense>

      <ContactShadows
        position={[0, 0.001, 0]}
        opacity={palette.shadowOpacity}
        scale={12}
        blur={2.4}
        far={6}
      />
      <Grid
        position={[0, 0, 0]}
        args={[20, 20]}
        cellSize={0.1}
        cellThickness={0.5}
        cellColor={palette.gridCell}
        sectionSize={1}
        sectionThickness={1}
        sectionColor={palette.gridSection}
        fadeDistance={12}
        fadeStrength={1.4}
        infiniteGrid
      />

      <OrbitControls
        makeDefault
        target={[0, frameH / 2, 0]}
        enableDamping
        dampingFactor={0.1}
        minDistance={1.2}
        maxDistance={10}
        maxPolarAngle={Math.PI / 2 - 0.02}
      />
    </Canvas>
  );
}

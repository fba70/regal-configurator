"use client";

import { create } from "zustand";
import {
  BOX_COLORS,
  type Box,
  type Frame,
  type MaterialId,
  type Section,
  type Shelf,
} from "./types";

const nextId = (() => {
  let n = 0;
  return (prefix: string) => `${prefix}_${++n}_${Date.now().toString(36)}`;
})();

export type Selection =
  | { kind: "section"; id: string }
  | { kind: "shelf"; id: string }
  | { kind: "box"; id: string }
  | null;

type State = {
  frame: Frame;
  material: MaterialId;
  sections: Section[];
  shelves: Shelf[];
  boxes: Box[];
  selected: Selection;
  activeSectionId: string | null;
};

type Actions = {
  setFrame: (patch: Partial<Frame>) => void;
  setMaterial: (m: MaterialId) => void;

  addSection: () => void;
  updateSection: (id: string, patch: Partial<Section>) => void;
  removeSection: (id: string) => void;

  addShelf: (sectionId: string) => void;
  updateShelf: (id: string, patch: Partial<Shelf>) => void;
  removeShelf: (id: string) => void;

  addBox: (shelfId: string) => void;
  updateBox: (id: string, patch: Partial<Box>) => void;
  removeBox: (id: string) => void;

  setSelected: (sel: Selection) => void;
  setActiveSection: (id: string | null) => void;

  reset: () => void;
};

const initial: State = (() => {
  const sectionA: Section = { id: "sec_a", width: 600 };
  const sectionB: Section = { id: "sec_b", width: 600 };
  const shelves: Shelf[] = [
    { id: "sh_a1", sectionId: sectionA.id, yPosition: 400, thickness: 20 },
    { id: "sh_a2", sectionId: sectionA.id, yPosition: 850, thickness: 20 },
    { id: "sh_a3", sectionId: sectionA.id, yPosition: 1300, thickness: 20 },
    { id: "sh_b1", sectionId: sectionB.id, yPosition: 500, thickness: 20 },
    { id: "sh_b2", sectionId: sectionB.id, yPosition: 1100, thickness: 20 },
  ];
  const boxes: Box[] = [
    {
      id: "bx_1",
      shelfId: "sh_a1",
      width: 280,
      height: 200,
      depth: 300,
      offsetX: 20,
      color: BOX_COLORS[0],
      label: "Bin 1",
    },
    {
      id: "bx_2",
      shelfId: "sh_a1",
      width: 280,
      height: 200,
      depth: 300,
      offsetX: 310,
      color: BOX_COLORS[1],
      label: "Bin 2",
    },
    {
      id: "bx_3",
      shelfId: "sh_b1",
      width: 400,
      height: 250,
      depth: 320,
      offsetX: 100,
      color: BOX_COLORS[2],
      label: "Tote",
    },
  ];
  return {
    frame: { height: 1800, depth: 350, boardThickness: 20 },
    material: "oak" as MaterialId,
    sections: [sectionA, sectionB],
    shelves,
    boxes,
    selected: null as Selection,
    activeSectionId: sectionA.id as string | null,
  };
})();

export const useConfigurator = create<State & Actions>((set) => ({
  ...initial,

  setFrame: (patch) => set((s) => ({ frame: { ...s.frame, ...patch } })),
  setMaterial: (material) => set({ material }),

  addSection: () =>
    set((s) => {
      const newSec = { id: nextId("sec"), width: 600 };
      return {
        sections: [...s.sections, newSec],
        activeSectionId: newSec.id,
      };
    }),

  updateSection: (id, patch) =>
    set((s) => ({
      sections: s.sections.map((sec) =>
        sec.id === id ? { ...sec, ...patch } : sec
      ),
    })),

  removeSection: (id) =>
    set((s) => {
      const shelfIds = s.shelves.filter((sh) => sh.sectionId === id).map((sh) => sh.id);
      const remaining = s.sections.filter((sec) => sec.id !== id);
      const nextActive =
        s.activeSectionId === id ? remaining[0]?.id ?? null : s.activeSectionId;
      return {
        sections: remaining,
        shelves: s.shelves.filter((sh) => sh.sectionId !== id),
        boxes: s.boxes.filter((bx) => !shelfIds.includes(bx.shelfId)),
        selected:
          s.selected && s.selected.kind === "section" && s.selected.id === id
            ? null
            : s.selected,
        activeSectionId: nextActive,
      };
    }),

  addShelf: (sectionId) =>
    set((s) => {
      const existing = s.shelves.filter((sh) => sh.sectionId === sectionId);
      const topY = existing.reduce((m, sh) => Math.max(m, sh.yPosition), 0);
      const newY = Math.min(topY + 400, s.frame.height - 100);
      return {
        shelves: [
          ...s.shelves,
          { id: nextId("sh"), sectionId, yPosition: newY, thickness: 20 },
        ],
      };
    }),

  updateShelf: (id, patch) =>
    set((s) => ({
      shelves: s.shelves.map((sh) => (sh.id === id ? { ...sh, ...patch } : sh)),
    })),

  removeShelf: (id) =>
    set((s) => ({
      shelves: s.shelves.filter((sh) => sh.id !== id),
      boxes: s.boxes.filter((bx) => bx.shelfId !== id),
    })),

  addBox: (shelfId) =>
    set((s) => {
      const color = BOX_COLORS[s.boxes.length % BOX_COLORS.length];
      return {
        boxes: [
          ...s.boxes,
          {
            id: nextId("bx"),
            shelfId,
            width: 250,
            height: 180,
            depth: 280,
            offsetX: 20,
            color,
            label: "Box",
          },
        ],
      };
    }),

  updateBox: (id, patch) =>
    set((s) => ({
      boxes: s.boxes.map((bx) => (bx.id === id ? { ...bx, ...patch } : bx)),
    })),

  removeBox: (id) =>
    set((s) => ({
      boxes: s.boxes.filter((bx) => bx.id !== id),
    })),

  setSelected: (sel) =>
    set((s) => {
      if (!sel) return { selected: null };
      // derive sectionId so we can switch the active tab in one step
      let sectionId: string | null = null;
      if (sel.kind === "section") sectionId = sel.id;
      else if (sel.kind === "shelf") {
        sectionId = s.shelves.find((sh) => sh.id === sel.id)?.sectionId ?? null;
      } else if (sel.kind === "box") {
        const box = s.boxes.find((b) => b.id === sel.id);
        sectionId = box
          ? s.shelves.find((sh) => sh.id === box.shelfId)?.sectionId ?? null
          : null;
      }
      return {
        selected: sel,
        activeSectionId: sectionId ?? s.activeSectionId,
      };
    }),

  setActiveSection: (id) => set({ activeSectionId: id }),

  reset: () => set(initial),
}));

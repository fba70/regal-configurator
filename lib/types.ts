export type MaterialId = "oak" | "walnut" | "white" | "black" | "steel";

export type MaterialPreset = {
  id: MaterialId;
  label: string;
  color: string;
  roughness: number;
  metalness: number;
};

export const MATERIALS: Record<MaterialId, MaterialPreset> = {
  oak: { id: "oak", label: "Oak", color: "#c8a472", roughness: 0.7, metalness: 0 },
  walnut: { id: "walnut", label: "Walnut", color: "#5b3a2a", roughness: 0.6, metalness: 0 },
  white: { id: "white", label: "White MDF", color: "#efece6", roughness: 0.8, metalness: 0 },
  black: { id: "black", label: "Black MDF", color: "#1c1c1c", roughness: 0.85, metalness: 0 },
  steel: { id: "steel", label: "Steel", color: "#a0a4a8", roughness: 0.3, metalness: 0.9 },
};

export const BOX_COLORS = [
  "#e07a5f",
  "#81b29a",
  "#f2cc8f",
  "#3d405b",
  "#cdd5e0",
  "#b08968",
  "#7d6b7d",
] as const;

export type Box = {
  id: string;
  shelfId: string;
  width: number;
  height: number;
  depth: number;
  offsetX: number;
  color: string;
  label?: string;
};

export type Shelf = {
  id: string;
  sectionId: string;
  yPosition: number;
  thickness: number;
};

export type Section = {
  id: string;
  width: number;
};

export type Frame = {
  height: number;
  depth: number;
  boardThickness: number;
};

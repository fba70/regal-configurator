"use client";

import { useEffect, useRef } from "react";
import { Plus, Trash2, Package, Layers } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { useConfigurator } from "@/lib/store";
import { BOX_COLORS, type Section, type Shelf } from "@/lib/types";
import { cn } from "@/lib/utils";
import { NumInput } from "./num-input";

const FLOOR_PREFIX = "floor:";
const floorShelfId = (sectionId: string) => `${FLOOR_PREFIX}${sectionId}`;

function ColorSwatches({
  value,
  onChange,
}: {
  value: string;
  onChange: (c: string) => void;
}) {
  return (
    <div className="flex items-center gap-1">
      {BOX_COLORS.map((c) => (
        <button
          key={c}
          type="button"
          aria-label={`color ${c}`}
          onClick={() => onChange(c)}
          className={
            "h-5 w-5 rounded-sm border transition-transform hover:scale-110 " +
            (value === c
              ? "border-foreground ring-2 ring-ring/40"
              : "border-border")
          }
          style={{ background: c }}
        />
      ))}
    </div>
  );
}

function SectionPanel({ section, index }: { section: Section; index: number }) {
  const frame = useConfigurator((s) => s.frame);
  const shelves = useConfigurator((s) => s.shelves);
  const boxes = useConfigurator((s) => s.boxes);
  const selected = useConfigurator((s) => s.selected);

  const updateSection = useConfigurator((s) => s.updateSection);
  const removeSection = useConfigurator((s) => s.removeSection);
  const addShelf = useConfigurator((s) => s.addShelf);
  const updateShelf = useConfigurator((s) => s.updateShelf);
  const removeShelf = useConfigurator((s) => s.removeShelf);
  const addBox = useConfigurator((s) => s.addBox);
  const updateBox = useConfigurator((s) => s.updateBox);
  const removeBox = useConfigurator((s) => s.removeBox);
  const setSelected = useConfigurator((s) => s.setSelected);

  const innerHeight = frame.height - 2 * frame.boardThickness;
  const floorShelf: Shelf & { isFloor: true } = {
    id: floorShelfId(section.id),
    sectionId: section.id,
    yPosition: 0,
    thickness: 0,
    isFloor: true,
  };
  const realShelves = shelves
    .filter((sh) => sh.sectionId === section.id)
    .sort((a, b) => b.yPosition - a.yPosition); // higher Y at top of the list
  const secShelves: Array<Shelf & { isFloor?: boolean }> = [
    ...realShelves,
    floorShelf, // floor always pinned at the bottom of the list
  ];

  const rowRefs = useRef<Map<string, HTMLDivElement | null>>(new Map());

  useEffect(() => {
    if (!selected) return;
    const id = selected.id;
    const el = rowRefs.current.get(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [selected]);

  const sectionWidthMax = section.width - 2 * frame.boardThickness;

  return (
    <div className="flex flex-col">
      <div className="flex items-center justify-between gap-2 border-b border-border/60 px-4 py-3">
        <div className="flex items-center gap-2">
          <Badge variant="secondary">Section {index + 1}</Badge>
          <span className="text-xs text-muted-foreground">Width</span>
          <NumInput
            ariaLabel={`Section ${index + 1} width`}
            value={section.width}
            onChange={(n) =>
              updateSection(section.id, { width: Math.max(150, n) })
            }
            min={150}
            max={2000}
            step={10}
          />
          <span className="text-xs text-muted-foreground">mm</span>
        </div>
        <div className="flex items-center gap-1">
          <Button size="sm" variant="secondary" onClick={() => addShelf(section.id)}>
            <Layers className="mr-1 h-3.5 w-3.5" /> Shelf
          </Button>
          <Button
            size="icon"
            variant="ghost"
            aria-label="Remove section"
            onClick={() => removeSection(section.id)}
            className="h-8 w-8 text-muted-foreground hover:text-destructive"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      <div className="px-4 py-3">
        <div className="flex flex-col gap-3">
          {secShelves.map((shelf) => {
            const shelfBoxes = boxes.filter((b) => b.shelfId === shelf.id);
            const isShelfSelected =
              !shelf.isFloor &&
              selected?.kind === "shelf" &&
              selected.id === shelf.id;
            return (
              <div
                key={shelf.id}
                ref={(el) => {
                  rowRefs.current.set(shelf.id, el);
                }}
                className={cn(
                  "rounded-lg border bg-card/40 p-3 transition-shadow",
                  shelf.isFloor
                    ? "border-dashed border-border/50"
                    : "border-border/60",
                  isShelfSelected && "ring-2 ring-primary/70"
                )}
                onClick={(e) => {
                  if (!shelf.isFloor && e.target === e.currentTarget) {
                    setSelected({ kind: "shelf", id: shelf.id });
                  }
                }}
              >
                <div className="flex flex-wrap items-center gap-2">
                  {shelf.isFloor ? (
                    <Badge
                      variant="outline"
                      className="border-dashed text-[10px] uppercase tracking-wider"
                    >
                      floor
                    </Badge>
                  ) : (
                    <>
                      <Badge variant="outline" className="text-[10px] uppercase tracking-wider">
                        shelf
                      </Badge>
                      <span className="text-xs text-muted-foreground">Y</span>
                      <NumInput
                        ariaLabel="Shelf Y position"
                        value={shelf.yPosition}
                        onChange={(n) =>
                          updateShelf(shelf.id, {
                            yPosition: Math.max(
                              0,
                              Math.min(n, innerHeight - shelf.thickness)
                            ),
                          })
                        }
                        min={0}
                        max={innerHeight - shelf.thickness}
                        step={10}
                      />
                      <span className="text-xs text-muted-foreground">thick</span>
                      <NumInput
                        ariaLabel="Shelf thickness"
                        value={shelf.thickness}
                        onChange={(n) =>
                          updateShelf(shelf.id, { thickness: Math.max(5, n) })
                        }
                        min={5}
                        max={60}
                        step={1}
                      />
                    </>
                  )}
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => addBox(shelf.id)}
                    className="h-7 text-xs"
                  >
                    <Plus className="mr-1 h-3 w-3" /> Box
                  </Button>
                  {!shelf.isFloor && (
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label="Remove shelf"
                      onClick={() => removeShelf(shelf.id)}
                      className="ml-auto h-7 w-7 text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </div>

                  {shelfBoxes.length > 0 && (
                    <div className="mt-3 flex flex-col gap-2">
                      {shelfBoxes.map((box, i) => {
                        const isBoxSelected =
                          selected?.kind === "box" && selected.id === box.id;
                        // Boxes can't overlap their left neighbour: each offset
                        // must clear the previous box (offset + width).
                        const prevBox = i > 0 ? shelfBoxes[i - 1] : null;
                        const minOffset = prevBox
                          ? prevBox.offsetX + prevBox.width
                          : 0;
                        return (
                          <div
                            key={box.id}
                            ref={(el) => {
                              rowRefs.current.set(box.id, el);
                            }}
                            onClick={() =>
                              setSelected({ kind: "box", id: box.id })
                            }
                            className={cn(
                              "flex flex-col gap-2 rounded-md border border-border/60 bg-muted/30 p-2 cursor-pointer transition-shadow",
                              isBoxSelected && "ring-2 ring-primary/70"
                            )}
                          >
                            <div className="flex items-center gap-2">
                              <Package className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                              <Input
                                aria-label="Box label"
                                value={box.label ?? ""}
                                onChange={(e) =>
                                  updateBox(box.id, { label: e.target.value })
                                }
                                placeholder="label"
                                className="h-7 min-w-0 flex-1 px-2 text-xs"
                                onClick={(e) => e.stopPropagation()}
                              />
                              <ColorSwatches
                                value={box.color}
                                onChange={(c) => updateBox(box.id, { color: c })}
                              />
                              <Button
                                size="icon"
                                variant="ghost"
                                aria-label="Remove box"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  removeBox(box.id);
                                }}
                                className="h-7 w-7 shrink-0 text-muted-foreground hover:text-destructive"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                            <div className="flex flex-wrap items-end gap-2">
                              <div className="flex flex-col gap-0.5">
                                <span className="text-[10px] text-muted-foreground">
                                  Width
                                </span>
                                <NumInput
                                  ariaLabel="Box width"
                                  value={box.width}
                                  onChange={(n) =>
                                    updateBox(box.id, { width: Math.max(20, n) })
                                  }
                                  min={20}
                                  max={sectionWidthMax}
                                  step={5}
                                  className="h-7 w-16 text-xs"
                                />
                              </div>
                              <div className="flex flex-col gap-0.5">
                                <span className="text-[10px] text-muted-foreground">
                                  Height
                                </span>
                                <NumInput
                                  ariaLabel="Box height"
                                  value={box.height}
                                  onChange={(n) =>
                                    updateBox(box.id, {
                                      height: Math.max(20, n),
                                    })
                                  }
                                  min={20}
                                  step={5}
                                  className="h-7 w-16 text-xs"
                                />
                              </div>
                              <div className="flex flex-col gap-0.5">
                                <span className="text-[10px] text-muted-foreground">
                                  Depth
                                </span>
                                <NumInput
                                  ariaLabel="Box depth"
                                  value={box.depth}
                                  onChange={(n) =>
                                    updateBox(box.id, { depth: Math.max(20, n) })
                                  }
                                  min={20}
                                  max={frame.depth}
                                  step={5}
                                  className="h-7 w-16 text-xs"
                                />
                              </div>
                              <div className="flex flex-col gap-0.5">
                                <span className="text-[10px] text-muted-foreground">
                                  Offset
                                </span>
                                <NumInput
                                  ariaLabel="Box offset X"
                                  value={box.offsetX}
                                  onChange={(n) =>
                                    updateBox(box.id, {
                                      offsetX: Math.max(minOffset, n),
                                    })
                                  }
                                  min={minOffset}
                                  max={Math.max(
                                    minOffset,
                                    sectionWidthMax - box.width
                                  )}
                                  step={5}
                                  className="h-7 w-16 text-xs"
                                />
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
      </div>
    </div>
  );
}

export function SectionsEditor() {
  const sections = useConfigurator((s) => s.sections);
  const activeSectionId = useConfigurator((s) => s.activeSectionId);
  const setActiveSection = useConfigurator((s) => s.setActiveSection);
  const addSection = useConfigurator((s) => s.addSection);

  const current =
    sections.find((s) => s.id === activeSectionId) ?? sections[0] ?? null;
  const currentId = current?.id ?? "";

  return (
    <Card className="flex flex-col">
      <CardHeader className="flex flex-row items-center justify-between gap-2 border-b border-border/60 pb-3">
        <CardTitle className="text-sm font-medium">
          Sections, Shelves &amp; Boxes
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col p-0">
        {sections.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6">
            <p className="text-sm text-muted-foreground">No sections yet.</p>
            <Button size="sm" variant="secondary" onClick={addSection}>
              <Plus className="mr-1 h-3.5 w-3.5" /> Add section
            </Button>
          </div>
        ) : (
          <Tabs
            value={currentId}
            onValueChange={setActiveSection}
            className="flex flex-col"
          >
            <div className="flex items-center gap-1 border-b border-border/60 px-3 py-2">
              <div className="min-w-0 flex-1 overflow-x-auto overflow-y-hidden">
                <TabsList className="inline-flex h-8 w-max gap-1 bg-transparent p-0">
                  {sections.map((s, i) => (
                    <TabsTrigger
                      key={s.id}
                      value={s.id}
                      className="h-7 shrink-0 whitespace-nowrap px-3 text-xs data-[state=active]:bg-secondary"
                    >
                      Section {i + 1}
                    </TabsTrigger>
                  ))}
                </TabsList>
              </div>
              <Button
                size="icon"
                variant="ghost"
                aria-label="Add section"
                onClick={addSection}
                className="h-7 w-7 shrink-0"
              >
                <Plus className="h-3.5 w-3.5" />
              </Button>
            </div>
            {sections.map((s, i) => (
              <TabsContent key={s.id} value={s.id} className="m-0">
                <SectionPanel section={s} index={i} />
              </TabsContent>
            ))}
          </Tabs>
        )}
      </CardContent>
    </Card>
  );
}

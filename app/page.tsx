"use client";

import dynamic from "next/dynamic";
import { FrameControls } from "@/components/frame-controls";
import { SectionsEditor } from "@/components/sections-editor";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { useConfigurator } from "@/lib/store";
import { RotateCcw } from "lucide-react";

const Scene3D = dynamic(
  () => import("@/components/scene-3d").then((m) => m.Scene3D),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center text-sm text-muted-foreground">
        Loading 3D viewport…
      </div>
    ),
  }
);

export default function Page() {
  const reset = useConfigurator((s) => s.reset);
  const sections = useConfigurator((s) => s.sections);
  const shelves = useConfigurator((s) => s.shelves);
  const boxes = useConfigurator((s) => s.boxes);

  return (
    <main className="flex h-screen w-full flex-col bg-background text-foreground">
      <header className="flex items-center justify-between border-b border-border/60 px-6 py-3">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-foreground text-background font-mono text-sm font-bold">
            R
          </div>
          <div>
            <h1 className="text-sm font-semibold leading-tight">
              Regal Configurator
            </h1>
            <p className="text-xs text-muted-foreground">
              {sections.length} sections · {shelves.length} shelves ·{" "}
              {boxes.length} boxes
            </p>
          </div>
        </div>
        <Button variant="ghost" size="sm" onClick={reset}>
          <RotateCcw className="mr-1.5 h-3.5 w-3.5" /> Reset
        </Button>
      </header>

      <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[580px_1fr]">
        <aside className="flex min-h-0 flex-col border-r border-border/60">
          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border/60 px-4 py-2.5">
            <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              Configuration
            </span>
            <ThemeToggle />
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">
            <div className="flex flex-col gap-4 p-4">
              <FrameControls />
              <SectionsEditor />
            </div>
          </div>
        </aside>
        <div className="relative min-h-0 bg-background">
          <Scene3D />
          <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex items-center justify-between text-[11px] text-muted-foreground">
            <span className="rounded-md bg-black/40 px-2 py-1 backdrop-blur-sm">
              Click parts to select · drag to orbit · scroll to zoom
            </span>
            <span className="rounded-md bg-black/40 px-2 py-1 font-mono backdrop-blur-sm tabular-nums">
              units: mm
            </span>
          </div>
        </div>
      </div>
    </main>
  );
}

"use client";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useConfigurator } from "@/lib/store";
import { MATERIALS, type MaterialId } from "@/lib/types";
import { NumInput } from "./num-input";

const MATERIAL_OPTIONS: MaterialId[] = ["oak", "walnut", "white", "black", "steel"];

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label className="text-[10px] uppercase tracking-wider text-muted-foreground">
        {label}
      </Label>
      {children}
    </div>
  );
}

export function FrameControls() {
  const frame = useConfigurator((s) => s.frame);
  const setFrame = useConfigurator((s) => s.setFrame);
  const material = useConfigurator((s) => s.material);
  const setMaterial = useConfigurator((s) => s.setMaterial);

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium">Frame</CardTitle>
      </CardHeader>
      <CardContent className="grid grid-cols-[1fr_1fr_1fr_1.4fr] items-end gap-3">
        <Field label="Height mm">
          <NumInput
            ariaLabel="Frame height"
            value={frame.height}
            onChange={(n) => setFrame({ height: Math.max(400, n) })}
            min={400}
            max={3000}
            step={10}
            className="w-full"
          />
        </Field>
        <Field label="Depth mm">
          <NumInput
            ariaLabel="Frame depth"
            value={frame.depth}
            onChange={(n) => setFrame({ depth: Math.max(150, n) })}
            min={150}
            max={800}
            step={10}
            className="w-full"
          />
        </Field>
        <Field label="Board mm">
          <NumInput
            ariaLabel="Board thickness"
            value={frame.boardThickness}
            onChange={(n) => setFrame({ boardThickness: Math.max(5, n) })}
            min={5}
            max={60}
            step={1}
            className="w-full"
          />
        </Field>
        <Field label="Material">
          <Select
            value={material}
            onValueChange={(v) => setMaterial(v as MaterialId)}
          >
            <SelectTrigger className="h-8 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {MATERIAL_OPTIONS.map((id) => (
                <SelectItem key={id} value={id}>
                  <span className="flex items-center gap-2">
                    <span
                      aria-hidden
                      className="inline-block h-3 w-3 rounded-sm border border-border"
                      style={{ background: MATERIALS[id].color }}
                    />
                    {MATERIALS[id].label}
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      </CardContent>
    </Card>
  );
}

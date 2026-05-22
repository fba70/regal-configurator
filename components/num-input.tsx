"use client";

import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type Props = {
  value: number;
  onChange: (n: number) => void;
  min?: number;
  max?: number;
  step?: number;
  className?: string;
  ariaLabel?: string;
};

export function NumInput({
  value,
  onChange,
  min = 0,
  max,
  step = 10,
  className,
  ariaLabel,
}: Props) {
  return (
    <Input
      aria-label={ariaLabel}
      type="number"
      value={Number.isFinite(value) ? value : ""}
      min={min}
      max={max}
      step={step}
      onChange={(e) => {
        const n = e.target.valueAsNumber;
        if (Number.isFinite(n)) onChange(n);
      }}
      className={cn("h-8 w-20 px-2 text-right tabular-nums", className)}
    />
  );
}

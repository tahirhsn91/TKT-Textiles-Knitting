import * as React from "react";
import { ChevronDown, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

export interface MultiSelectOption {
  value: string;
  label: string;
}

interface MultiSelectProps {
  options: MultiSelectOption[];
  selected: string[];
  onChange: (values: string[]) => void;
  placeholder?: string;
  className?: string;
}

export function MultiSelect({
  options,
  selected,
  onChange,
  placeholder = "All",
  className,
}: MultiSelectProps) {
  const [open, setOpen] = React.useState(false);

  const allSelected  = options.length > 0 && options.every((o) => selected.includes(o.value));
  const someSelected = selected.length > 0 && !allSelected;
  const noneSelected = selected.length === 0;

  function toggle(value: string) {
    if (selected.includes(value)) {
      onChange(selected.filter((v) => v !== value));
    } else {
      onChange([...selected, value]);
    }
  }

  function toggleAll() {
    if (allSelected) {
      onChange([]);
    } else {
      onChange(options.map((o) => o.value));
    }
  }

  function clearAll() {
    onChange([]);
  }

  const label = React.useMemo(() => {
    if (noneSelected) return placeholder;
    if (allSelected)  return "All selected";
    if (selected.length === 1) {
      return options.find((o) => o.value === selected[0])?.label ?? selected[0];
    }
    return `${selected.length} selected`;
  }, [selected, options, placeholder, noneSelected, allSelected]);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className={cn(
            "h-9 w-full justify-between text-sm font-normal px-3",
            noneSelected ? "text-muted-foreground" : "text-foreground",
            className
          )}
        >
          <span className="truncate">{label}</span>
          <div className="flex items-center shrink-0 ml-1 gap-0.5">
            {selected.length > 0 && (
              <span
                role="button"
                tabIndex={0}
                aria-label="Clear all selections"
                className="rounded-sm p-0.5 hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                onClick={(e) => { e.stopPropagation(); clearAll(); }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); clearAll(); }
                }}
              >
                <X className="h-3 w-3 text-muted-foreground" />
              </span>
            )}
            <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
          </div>
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className="w-[var(--radix-popover-trigger-width)] min-w-[13rem] p-0"
        align="start"
        sideOffset={6}
        collisionPadding={8}
      >
        <div className="max-h-[min(20rem,var(--radix-popover-content-available-height))] overflow-y-auto overscroll-contain py-1">
          {/* Select All row — pinned while the option list scrolls */}
          <div
            role="checkbox"
            aria-checked={allSelected ? true : someSelected ? "mixed" : false}
            tabIndex={0}
            className="sticky top-0 z-10 flex cursor-pointer items-center gap-2 border-b border-border/60 bg-popover px-3 py-2 text-sm font-medium hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            onClick={toggleAll}
            onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggleAll(); } }}
          >
            <Checkbox
              checked={allSelected ? true : someSelected ? "indeterminate" : false}
              onCheckedChange={toggleAll}
              className="pointer-events-none"
              aria-hidden="true"
              tabIndex={-1}
            />
            <span>Select All</span>
          </div>
          {options.map((option) => {
            const checked = selected.includes(option.value);
            return (
              <div
                key={option.value}
                role="checkbox"
                aria-checked={checked}
                tabIndex={0}
                className="flex cursor-pointer items-center gap-2 rounded-md mx-1 px-2.5 py-2 text-sm hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                onClick={() => toggle(option.value)}
                onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(option.value); } }}
              >
                <Checkbox
                  checked={checked}
                  onCheckedChange={() => toggle(option.value)}
                  className="pointer-events-none"
                  aria-hidden="true"
                  tabIndex={-1}
                />
                <span className="truncate">{option.label}</span>
              </div>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}

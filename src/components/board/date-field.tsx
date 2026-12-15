import { format } from "date-fns";
import { CalendarIcon, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

function toDate(value: string): Date | undefined {
  const [y, m, d] = value.split("-").map(Number);
  if (y === undefined || m === undefined || d === undefined) return undefined;
  const date = new Date(y, m - 1, d);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

/** A date picker that reads and writes YYYY-MM-DD; an empty string means no date. */
export function DateField({
  id,
  value,
  onChange,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const selected = value === "" ? undefined : toDate(value);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
        <PopoverTrigger asChild>
          <Button
            id={id}
            type="button"
            variant="outline"
            className={cn("h-10 justify-start font-normal", selected === undefined && "text-muted-foreground")}
          >
            <CalendarIcon className="size-4" />
            {selected === undefined ? "Pick a date" : format(selected, "d MMM yyyy")}
          </Button>
        </PopoverTrigger>
        {value !== "" && (
          <Button type="button" variant="ghost" size="icon" aria-label="Clear date" onClick={() => onChange("")}>
            <X className="size-4" />
          </Button>
        )}
      </div>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          selected={selected}
          {...(selected === undefined ? {} : { defaultMonth: selected })}
          onSelect={(date) => {
            onChange(date === undefined ? "" : format(date, "yyyy-MM-dd"));
            setOpen(false);
          }}
          className="pointer-events-auto p-3"
        />
      </PopoverContent>
    </Popover>
  );
}

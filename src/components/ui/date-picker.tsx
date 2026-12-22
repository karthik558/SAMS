import * as React from "react"
import { format } from "date-fns"
import { Calendar as CalendarIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"

export interface DatePickerProps {
  id?: string
  date?: Date
  setDate?: (date?: Date) => void
  className?: string
  placeholder?: string
  disabled?: boolean
  disabledDates?: (date: Date) => boolean
}

export function DatePicker({
  id,
  date,
  setDate,
  className,
  placeholder = "Pick a date",
  disabled = false,
  disabledDates,
}: DatePickerProps) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          className={cn(
            "h-auto min-h-10 w-full justify-start whitespace-normal px-3 py-2 text-left font-semibold",
            !date && "text-muted-foreground",
            className
          )}
          disabled={disabled}
        >
          <CalendarIcon className="h-4 w-4 text-primary" />
          {date ? format(date, "PPP") : <span>{placeholder}</span>}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          defaultMonth={date}
          selected={date}
          onSelect={setDate}
          initialFocus
          disabled={disabledDates}
        />
      </PopoverContent>
    </Popover>
  )
}

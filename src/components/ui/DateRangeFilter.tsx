import { CalendarDays, X } from "lucide-react";
import { Input } from "./Field";

export interface DateRangeValue {
  from: string;
  to: string;
}

export interface DateRangeFilterProps {
  value: DateRangeValue;
  onChange: (value: DateRangeValue) => void;
  disabled?: boolean;
}


export function DateRangeFilter({
  value,
  onChange,
  disabled = false,
}: DateRangeFilterProps) {
  const active = Boolean(value.from || value.to);

  return (
    <div className="date-range" role="group" aria-label="Filtrer par période">
      <span className="date-range__legend">
        <CalendarDays size={15} aria-hidden="true" />
        Période
      </span>
      <label className="date-range__field">
        <span>Du</span>
        <Input
          type="date"
          value={value.from}
          max={value.to || undefined}
          disabled={disabled}
          aria-label="Date de début"
          onChange={(event) => onChange({ ...value, from: event.target.value })}
        />
      </label>
      <label className="date-range__field">
        <span>Au</span>
        <Input
          type="date"
          value={value.to}
          min={value.from || undefined}
          disabled={disabled}
          aria-label="Date de fin"
          onChange={(event) => onChange({ ...value, to: event.target.value })}
        />
      </label>
      {active && (
        <button
          type="button"
          className="icon-btn date-range__clear"
          onClick={() => onChange({ from: "", to: "" })}
          title="Effacer la période"
          aria-label="Effacer la période"
          disabled={disabled}
        >
          <X size={15} />
        </button>
      )}
    </div>
  );
}

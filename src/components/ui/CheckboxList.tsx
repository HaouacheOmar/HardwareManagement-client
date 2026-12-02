import { useMemo, useState, type ReactNode } from "react";
import { Search } from "lucide-react";

export interface CheckboxOption {
  value: number;
  label: string;
  hint?: string;
}

export function CheckboxList({
  options,
  selected,
  onChange,
  searchable = false,
  emptyText = "Aucune option disponible.",
  maxHeight = 260,
}: {
  options: CheckboxOption[];
  selected: number[];
  onChange: (next: number[]) => void;
  searchable?: boolean;
  emptyText?: string;
  maxHeight?: number;
}): ReactNode {
  const [filter, setFilter] = useState("");

  const visible = useMemo(() => {
    const term = filter.trim().toLowerCase();
    if (!term) return options;
    return options.filter(
      (option) =>
        option.label.toLowerCase().includes(term) ||
        (option.hint ?? "").toLowerCase().includes(term),
    );
  }, [filter, options]);

  const toggle = (value: number) => {
    onChange(
      selected.includes(value)
        ? selected.filter((item) => item !== value)
        : [...selected, value],
    );
  };

  return (
    <div className="checkbox-list">
      {searchable && options.length > 8 && (
        <div className="checkbox-list__search">
          <Search size={15} />
          <input
            type="search"
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
            placeholder="Filtrer la liste…"
            aria-label="Filtrer la liste"
          />
        </div>
      )}
      <div className="checkbox-list__body" style={{ maxHeight }}>
        {visible.length === 0 ? (
          <p className="checkbox-list__empty">{emptyText}</p>
        ) : (
          visible.map((option) => (
            <label key={option.value} className="checkbox-list__item">
              <input
                type="checkbox"
                checked={selected.includes(option.value)}
                onChange={() => toggle(option.value)}
              />
              <span>
                <span className="checkbox-list__label">{option.label}</span>
                {option.hint && (
                  <span className="checkbox-list__hint">{option.hint}</span>
                )}
              </span>
            </label>
          ))
        )}
      </div>
      <p className="checkbox-list__count">
        {selected.length} sélectionné{selected.length > 1 ? "s" : ""}
      </p>
    </div>
  );
}

import { Search } from "lucide-react";

export function SearchInput({
  value,
  onChange,
  placeholder = "Rechercher…",
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  return (
    <div className="search-input">
      <Search className="search-input__icon" size={17} />
      <input
        className="input"
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        // Dans un formulaire, Entrée enverrait tout avant la fin de la saisie.
        onKeyDown={(event) => {
          if (event.key === "Enter") event.preventDefault();
        }}
        placeholder={placeholder}
        aria-label={placeholder}
      />
    </div>
  );
}

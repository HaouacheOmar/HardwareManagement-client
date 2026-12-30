import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import type { ListParams, Paginated } from "@/api/types";
import { cn } from "@/lib/format";
import { useDebouncedValue } from "@/lib/useDebouncedValue";

const NOMBRE_AFFICHE = 20;

interface SearchSelectProps<T> {
  id: string;
  selected: T | null;
  onSelect: (item: T) => void;
  getLabel: (item: T) => string;
  /** Clé de cache et appel de la liste, par exemple `queryKeys.consommables`. */
  queryKey: (params: ListParams) => readonly unknown[];
  list: (params: ListParams) => Promise<Paginated<T>>;
  /** Filtres toujours appliqués, en plus de la recherche. */
  params?: ListParams;
  placeholder?: string;
  /** Texte affiché quand il n'y a rien à choisir, même sans recherche. */
  emptyText?: string;
}

/**
 * Liste de choix avec recherche, pour les listes trop longues pour un `Select`.
 * La recherche est faite par le serveur : tous les éléments sont trouvables,
 * même si seuls les premiers sont affichés.
 */
export function SearchSelect<T extends { id: number }>({
  id,
  selected,
  onSelect,
  getLabel,
  queryKey,
  list,
  params,
  placeholder = "Rechercher…",
  emptyText = "Aucun élément disponible.",
}: SearchSelectProps<T>) {
  const [open, setOpen] = useState(false);
  // `null` : l'utilisateur ne cherche pas, on affiche l'élément choisi.
  const [text, setText] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const activeRef = useRef<HTMLLIElement>(null);

  const search = (text ?? "").trim();
  const debouncedSearch = useDebouncedValue(search);
  const listParams: ListParams = {
    ...params,
    page_size: NOMBRE_AFFICHE,
    search: debouncedSearch || undefined,
  };
  const query = useQuery({
    queryKey: queryKey(listParams),
    queryFn: () => list(listParams),
    enabled: open,
  });

  // Pendant la frappe, on cache les anciens résultats : la touche Entrée ne
  // doit pas choisir un élément d'une recherche précédente.
  const loading = search !== debouncedSearch || query.isPending;
  const items = loading ? [] : query.data?.results ?? [];
  const total = query.data?.count ?? 0;
  const listId = `${id}-liste`;

  useEffect(() => {
    if (open) activeRef.current?.scrollIntoView({ block: "nearest" });
  }, [open, activeIndex]);

  const show = () => {
    setActiveIndex(0);
    setOpen(true);
  };

  const close = () => {
    setOpen(false);
    setText(null);
  };

  const choose = (item: T) => {
    onSelect(item);
    close();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      // Entrée choisit un élément ; elle n'envoie jamais le formulaire.
      event.preventDefault();
      const item = items[activeIndex];
      if (open && item) choose(item);
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) {
        show();
      } else {
        const next = activeIndex + (event.key === "ArrowDown" ? 1 : -1);
        setActiveIndex(Math.max(0, Math.min(items.length - 1, next)));
      }
    } else if (event.key === "Escape" && open) {
      // Ferme la liste, mais pas la fenêtre qui la contient.
      event.stopPropagation();
      close();
    }
  };

  let message: string | null = null;
  if (loading) message = "Recherche…";
  else if (query.isError) message = "Chargement impossible.";
  else if (items.length === 0) {
    message = search ? `Aucun résultat pour « ${search} ».` : emptyText;
  }

  return (
    <div className="search-select">
      <input
        id={id}
        className="select"
        type="text"
        role="combobox"
        autoComplete="off"
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={
          open && items[activeIndex] ? `${listId}-${items[activeIndex].id}` : undefined
        }
        value={text ?? (selected ? getLabel(selected) : "")}
        placeholder={placeholder}
        onChange={(event) => {
          setText(event.target.value);
          show();
        }}
        // Tout sélectionner permet de taper directement une autre recherche.
        onFocus={(event) => event.target.select()}
        onClick={() => {
          if (!open) show();
        }}
        onBlur={close}
        onKeyDown={handleKeyDown}
      />
      {open && (
        <div
          className="search-select__panel"
          // Le champ garde le curseur, sinon la liste se fermerait avant le clic.
          onMouseDown={(event) => event.preventDefault()}
        >
          <ul className="search-select__list" id={listId} role="listbox">
            {items.map((item, index) => (
              <li
                key={item.id}
                id={`${listId}-${item.id}`}
                ref={index === activeIndex ? activeRef : undefined}
                role="option"
                aria-selected={item.id === selected?.id}
                className={cn(
                  "search-select__option",
                  index === activeIndex && "search-select__option--active",
                )}
                onMouseEnter={() => setActiveIndex(index)}
                onClick={() => choose(item)}
              >
                {getLabel(item)}
              </li>
            ))}
          </ul>
          {message && (
            <p className="search-select__info" role="status">
              {message}
            </p>
          )}
          {items.length > 0 && total > items.length && (
            <p className="search-select__info">
              {items.length} affichés sur {total} : précisez la recherche.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

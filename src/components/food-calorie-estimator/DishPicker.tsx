"use client";

import { useId, useRef, useState } from "react";
import { Search } from "lucide-react";
import type { Food } from "./estimate";

/** Searchable dish list. */
export function DishPicker({
  foods,
  label,
  onPick,
  onClose,
}: {
  foods: Food[];
  label: string;
  onPick: (food: Food) => void;
  onClose: () => void;
}) {
  const id = useId();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const list = useRef<HTMLUListElement>(null);

  const q = query.trim().toLowerCase();
  const found = foods.filter((f) => f.name.toLowerCase().includes(q));

  const move = (next: number) => {
    if (!found.length) return;
    const i = (next + found.length) % found.length;
    setActive(i);
    list.current?.children[i]?.scrollIntoView({ block: "nearest" });
  };

  return (
    <div className="mt-3 rounded-2xl border border-line bg-bg p-2 focus-within:border-accent">
      <div className="flex items-center gap-2 px-2">
        <Search className="size-4 shrink-0 text-muted" aria-hidden />
        <input
          autoFocus
          role="combobox"
          aria-label={label}
          aria-expanded
          aria-controls={`${id}-list`}
          aria-activedescendant={found[active] ? `${id}-${active}` : undefined}
          autoComplete="off"
          value={query}
          placeholder="Ramen"
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") move(active + 1);
            else if (e.key === "ArrowUp") move(active - 1);
            else if (e.key === "Enter" && found[active]) onPick(found[active]);
            else if (e.key === "Escape") onClose();
            else return;
            e.preventDefault();
          }}
          className="h-10 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted sm:text-sm"
        />
        <button
          type="button"
          onClick={onClose}
          className="rounded-full px-2 py-1 text-sm text-muted transition-colors hover:text-fg"
        >
          Cancel
        </button>
      </div>
      {/* data-lenis-prevent lets this list scroll on its own under the site's smooth scroll */}
      <ul
        ref={list}
        id={`${id}-list`}
        role="listbox"
        aria-label="Dishes"
        data-lenis-prevent
        className="mt-1 max-h-56 overflow-y-auto overscroll-contain"
      >
        {found.map((f, i) => (
          <li
            key={f.class_id}
            id={`${id}-${i}`}
            role="option"
            aria-selected={i === active}
            onClick={() => onPick(f)}
            onPointerMove={() => setActive(i)}
            className={`cursor-pointer rounded-xl px-3 py-2 text-sm font-medium ${
              i === active ? "bg-accent-soft" : ""
            }`}
          >
            {f.name}
          </li>
        ))}
      </ul>
      {found.length === 0 && (
        <p role="status" className="px-3 py-2 text-sm text-muted">
          No dish matches that name.
        </p>
      )}
    </div>
  );
}

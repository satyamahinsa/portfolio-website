import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { number } from "./format";
import type { Planned } from "./restock";
import s from "./stok-pintar.module.css";

const groups = [
  { status: "now", name: "Buy now", color: "var(--now)" },
  { status: "soon", name: "Buy soon", color: "var(--soon)" },
] as const;

/** How many products to buy now and soon, each with a list that opens. */
export function StockToBuy({ plan }: { plan: Planned[] }) {
  const [open, setOpen] = useState<string | null>(null);
  const box = useRef<HTMLDivElement>(null);

  // A click elsewhere closes the list; Escape does too and returns to its button.
  useEffect(() => {
    if (!open) return;
    const away = (event: MouseEvent) => {
      if (!box.current?.contains(event.target as Node)) setOpen(null);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      box.current?.querySelector<HTMLButtonElement>("[aria-expanded=true]")?.focus();
      setOpen(null);
    };
    document.addEventListener("click", away);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("click", away);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  return (
    <div className={s.pane}>
      <div className="flex flex-wrap items-center justify-between gap-x-3">
        <h3 className={s.title}>Stock to buy</h3>
        <span className="text-sm text-muted">31 December 2025</span>
      </div>
      <div ref={box} className={`${s.buy} ${open ? s.buyOpen : ""}`}>
        {groups.map(({ status, name, color }) => {
          const products = plan.filter((product) => product.status === status);
          const shown = open === status && products.length > 0;
          const action = shown ? "Hide" : "View";
          return (
            <div key={status} style={{ "--color": color } as React.CSSProperties}>
              <p className={s.buyCount}>
                <strong>{products.length}</strong>
                {name}
              </p>
              <button
                type="button"
                className={s.dropButton}
                disabled={!products.length}
                aria-expanded={shown}
                aria-controls={`list-${status}`}
                aria-label={`${action} products to ${name.toLowerCase()}`}
                onClick={() => setOpen(shown ? null : status)}
              >
                <span>{products.length ? `${action} products` : "No products"}</span>
                {products.length > 0 && <ChevronDown aria-hidden className={`size-4 shrink-0 transition-transform ${shown ? "rotate-180" : ""}`} />}
              </button>
              {/* data-lenis-prevent lets the list scroll by itself on a page with smooth scrolling. */}
              <ul id={`list-${status}`} hidden={!shown} tabIndex={0} aria-label={`Products to ${name.toLowerCase()}`} className={s.dropList} data-lenis-prevent>
                {products.map((product) => (
                  <li key={product.name} className={s.line}>
                    <span>{product.name}</span>
                    <span className="text-muted">{product.daysLeft ? `${number(product.daysLeft, 1)} days` : "Out"}</span>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
      <a href="#orders" className={`${s.plan} ${open ? "invisible" : ""}`}>
        Plan the order
      </a>
    </div>
  );
}

import { UNSURE, title } from "../bins";
import { metadata } from "../classifier/model";
import { percent } from "../classifier/prediction";
import type { Item } from "./state";

const order = [...metadata.labels, UNSURE];

function note({ prediction, bin }: Item) {
  const [first, second] = prediction!.scores;
  return bin === UNSURE ? `Maybe ${first.label} ${percent(first.p)} or ${second.label} ${percent(second.p)}` : `${percent(first.p)} sure`;
}

/** The sorted photos, in the order of the bins. */
export function Contents({ items }: { items: Item[] }) {
  const ordered = [...items].sort((a, b) => order.indexOf(a.bin!) - order.indexOf(b.bin!));
  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {ordered.map((item) => (
        <li key={item.id} className="flex items-center gap-4 rounded-2xl border border-line bg-bg p-3">
          {/* eslint-disable-next-line @next/next/no-img-element -- a local photo that must not leave the browser */}
          <img src={item.url} alt={item.name} className="size-18 shrink-0 rounded-xl object-cover" />
          <div className="min-w-0 flex-1">
            <p className="font-medium">{title(item.bin!)}</p>
            <p className="mt-0.5 text-sm leading-snug text-muted">{note(item)}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

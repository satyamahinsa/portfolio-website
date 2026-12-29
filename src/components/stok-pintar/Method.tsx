import { CalendarClock, ChevronDown, ClipboardList, Database, Truck } from "lucide-react";

const steps = [
  { Icon: Database, title: "Read the records", body: "Sales and stock per product come from the pharmacy data set." },
  { Icon: CalendarClock, title: "Count the days left", body: "Current stock is divided by average daily sales." },
  { Icon: Truck, title: "Compare with delivery", body: "Stock that ends before a delivery arrives goes to the top." },
  { Icon: ClipboardList, title: "Suggest an order", body: "You set the delivery time and how long stock should last. The quantity follows." },
];

const A = ({ href, children }: { href: string; children: React.ReactNode }) => (
  <a href={href} target="_blank" rel="noreferrer" className="text-(--fresh-text) underline underline-offset-4">
    {children}
  </a>
);

function Fold({ name, open = false, children }: { name: string; open?: boolean; children: React.ReactNode }) {
  return (
    <details open={open} className="group border-t border-line first:border-t-0">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-5 font-medium sm:px-7 [&::-webkit-details-marker]:hidden">
        {name}
        <ChevronDown className="size-5 shrink-0 text-muted transition-transform group-open:rotate-180" aria-hidden />
      </summary>
      <div className="space-y-4 px-5 pb-7 leading-relaxed text-muted sm:px-7">{children}</div>
    </details>
  );
}

export function Method() {
  return (
    <div className="overflow-hidden rounded-[1.75rem] border border-line bg-surface">
      <Fold name="The four steps" open>
        <ol className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map(({ Icon, title, body }) => (
            <li key={title}>
              <Icon className="size-5 text-(--fresh-text)" aria-hidden />
              <p className="mt-3 font-medium text-fg">{title}</p>
              <p className="mt-1 text-sm">{body}</p>
            </li>
          ))}
        </ol>
      </Fold>

      <Fold name="What isn't measured">
        <p>
          <strong className="font-medium text-fg">The order rule has not been tested against real orders, and it has no safety stock yet.</strong> Treat
          the quantities as a first estimate.
        </p>
        <p>The data has no purchase prices or delivery times, so order values use selling prices and you set the delivery time yourself.</p>
      </Fold>

      <Fold name="Data, code, and license">
        <p>
          Nugroho, D. P., Sudargo, E. R., Liong, E. C. E., &amp; Sutoyo, R. (2026).{" "}
          <A href="https://doi.org/10.17632/w6zjtdjk9m.3">IRPD: Indonesian Retail Pharmacy Sales and Stock Transaction Dataset (2023–2025)</A>. Mendeley
          Data. Licensed under <A href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</A>.
        </p>
        <p>
          Changes made here: the records were summed per day, month, hour, and product, some product names were shortened, and the category name Generik was
          translated.
        </p>
        <p>
          The SQL queries, the export, and the checks of the numbers are in the{" "}
          <A href="https://github.com/satyamahinsa/stok-pintar">code of this project</A>.
        </p>
      </Fold>
    </div>
  );
}

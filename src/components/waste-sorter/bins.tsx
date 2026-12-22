import {
  Apple,
  BatteryFull,
  CircleQuestionMark,
  Cylinder,
  FileText,
  Footprints,
  Milk,
  Package,
  Shirt,
  Trash2,
  Wine,
  type LucideIcon,
} from "lucide-react";

export const UNSURE = "unsure";

const icons: Record<string, LucideIcon> = {
  battery: BatteryFull,
  biological: Apple,
  cardboard: Package,
  clothes: Shirt,
  glass: Wine,
  metal: Cylinder,
  paper: FileText,
  plastic: Milk,
  shoes: Footprints,
  trash: Trash2,
  [UNSURE]: CircleQuestionMark,
};

export const title = (label: string) => label.charAt(0).toUpperCase() + label.slice(1);

export type Tone = "right" | "wrong" | "unsure" | "answer"; // after a throw; "answer" is the bin it should have been

// Body, lid, and the icon on the sticker.
const NAVY = "[--bin:#2a4fae] [--lid:#142f74] dark:[--bin:#4a74d8] dark:[--lid:#8fb0ff]";
const GREEN = "[--bin:#1f9d50] [--lid:#14703a]";
const RED = "[--bin:#d03a3a] [--lid:#962020]";
const AMBER = "[--bin:#c98a1b] [--lid:#8a5a0c]";

const paints: Record<Tone, { colors: string; floor: string; name: string }> = {
  right: { colors: GREEN, floor: "fill-green-700 dark:fill-green-400", name: "text-green-700 dark:text-green-400" },
  wrong: { colors: RED, floor: "fill-red-700 dark:fill-red-400", name: "text-red-700 dark:text-red-400" },
  unsure: { colors: AMBER, floor: "fill-amber-700 dark:fill-amber-300", name: "text-amber-900 dark:text-amber-200" },
  answer: { colors: NAVY, floor: "fill-green-700 dark:fill-green-400", name: "text-green-700 dark:text-green-400" },
};

type Props = {
  label: string;
  open?: boolean;
  wait?: number; // seconds before the lid opens
  active?: boolean;
  tone?: Tone;
  count?: number;
  className?: string;
};

/**
 * A wheelie bin with a lid and its name. It is as wide as its parent.
 * `data-rim` marks the opening, where photos go in, and `data-front` the part that hides them.
 */
export function Bin({ label, open = false, wait = 0, active = false, tone, count, className = "" }: Props) {
  const Icon = icons[label] ?? Package;
  const paint = tone && paints[tone];
  const colors = paint?.colors ?? (label === UNSURE ? AMBER : NAVY);
  return (
    <>
      <span className={`relative block ${className}`}>
        <span data-rim={label} className="absolute inset-x-0 top-[27.6%]" />
        <svg viewBox="0 0 120 152" aria-hidden className={`block w-full overflow-visible ${colors}`}>
          <ellipse
            cx="60"
            cy="146"
            rx={paint || active ? 60 : 48}
            ry={paint || active ? 8 : 5}
            className={`transition-all ${paint?.floor ?? (active ? "fill-accent" : "fill-fg/12")}`}
          />
          <path d="M92 34h14v12" fill="none" stroke="var(--lid)" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="18" y="36" width="84" height="14" rx="3" fill="#0a1126" />
          <g
            style={{ transform: `rotate(${open ? -80 : 0}deg)`, transitionDelay: `${open ? wait : 0}s` }}
            className="origin-[18px_38px] transition-transform duration-250 ease-out motion-reduce:transition-none"
          >
            <path d="M18 30c2-9 10-13 20-13h44c10 0 18 4 20 13z" fill="var(--lid)" />
            <rect x="11" y="29" width="98" height="10" rx="5" fill="var(--lid)" />
            <path d="M36 23h48" stroke="#fff" strokeOpacity="0.35" strokeWidth="3" strokeLinecap="round" />
          </g>
          {[33, 87].map((x) => (
            <g key={x}>
              <circle cx={x} cy="140" r="9" fill="#141821" />
              <circle cx={x} cy="140" r="3.5" fill="#9aa3b5" />
            </g>
          ))}
          <path data-front d="M15 42h90l-8 92a8 8 0 0 1-8 7H31a8 8 0 0 1-8-7z" fill="var(--bin)" className="transition-[fill]" />
          <path d="M15 42h90l-0.9 10H15.9z" fill="var(--lid)" className="transition-[fill]" />
          <path d="M31 62l4 68M89 62l-4 68" stroke="#000" strokeOpacity="0.2" strokeWidth="4" strokeLinecap="round" />
          <circle cx="60" cy="92" r="24" fill="#fff" />
          <Icon x="46" y="78" width="28" height="28" color="#142f74" />
        </svg>
      </span>
      <span className={`mt-2 block text-center text-xs sm:text-[13px] ${active || tone ? "font-semibold" : ""} ${paint?.name ?? ""}`}>{title(label)}</span>
      {count !== undefined && <span className="block text-center font-mono text-[13px] text-muted tabular-nums">{count}</span>}
    </>
  );
}

/** Closed bins that show what is coming, before there is a photo. */
export function BinRow({ labels }: { labels: string[] }) {
  return (
    <div aria-hidden className="mt-7 flex flex-wrap justify-center gap-x-2 gap-y-4 sm:gap-x-3">
      {labels.map((label) => (
        <div key={label} className={`sm:w-20 ${labels.length > 5 ? "w-16" : "w-[17%]"}`}>
          <Bin label={label} />
        </div>
      ))}
    </div>
  );
}

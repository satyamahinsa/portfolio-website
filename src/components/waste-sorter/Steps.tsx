import { Camera, Check, Crosshair, Hand, ListFilter, type LucideIcon } from "lucide-react";
import { MAX_PHOTOS } from "./auto-sort/state";

export type Mode = "sort" | "throw";

const steps: Record<Mode, { Icon: LucideIcon; name: string; body: string }[]> = {
  sort: [
    { Icon: Camera, name: "Add your photos", body: `Take them now or choose up to ${MAX_PHOTOS}. One item per photo.` },
    { Icon: Crosshair, name: "Watch them fly", body: "The model picks a bin for each photo." },
    { Icon: ListFilter, name: "See what went where", body: "Press a bin to see its photos. Unclear ones go to Unsure." },
  ],
  throw: [
    { Icon: Camera, name: "Add one photo", body: "Take it now or choose a file." },
    { Icon: Hand, name: "Pull, aim, let go", body: "Pull the photo down like a slingshot and follow the dots." },
    { Icon: Check, name: "See if you were right", body: "The bin turns green or red, and the full result opens below." },
  ],
};

/** How to play the chosen mode. */
export function Steps({ mode }: { mode: Mode }) {
  return (
    <ol aria-label="How to play" className="grid gap-x-7 gap-y-5 px-1 sm:px-0 md:grid-cols-3">
      {steps[mode].map(({ Icon, name, body }, i) => (
        <li key={name} className="flex gap-3.5">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-surface-2 text-accent">
            <Icon className="size-5" aria-hidden />
          </span>
          <div>
            <p className="text-[15px] font-semibold">
              {i + 1}. {name}
            </p>
            <p className="mt-0.5 text-sm leading-relaxed text-muted">{body}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

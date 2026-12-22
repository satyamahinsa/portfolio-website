"use client";

import { useState } from "react";
import { Hand, Images } from "lucide-react";
import { AutoSort } from "./auto-sort/AutoSort";
import { useClassifier } from "./classifier/client";
import { Steps, type Mode } from "./Steps";
import { ThrowOne } from "./throw/ThrowOne";

const modes = [
  { id: "sort", label: "Sort a batch", Icon: Images },
  { id: "throw", label: "Throw one", Icon: Hand },
] as const;

/** The mode switch, how to play, and the stage. Both modes stay mounted, so switching never loses a batch. */
export function Sorter() {
  const [mode, setMode] = useState<Mode>("sort");
  const classifier = useClassifier();

  return (
    <section id="play" aria-label="Try it" className="scroll-mt-24 rounded-[1.75rem] border border-line bg-surface p-3 sm:p-6">
      <div className="flex justify-center pt-1 sm:pt-0">
        <div role="group" aria-label="Mode" className="inline-flex gap-1 rounded-full border border-line p-1">
          {modes.map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              aria-pressed={mode === id}
              onClick={() => setMode(id)}
              className={`inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-medium transition-colors sm:px-6 ${
                mode === id ? "bg-accent text-accent-fg" : "text-muted hover:text-fg"
              }`}
            >
              <Icon className="size-4" aria-hidden /> {label}
            </button>
          ))}
        </div>
      </div>

      <div className="my-5 border-y border-line py-5 sm:my-6 sm:py-6">
        <Steps mode={mode} />
      </div>

      <div>
        <div hidden={mode !== "sort"}>
          <AutoSort {...classifier} />
        </div>
        <div hidden={mode !== "throw"}>
          <ThrowOne {...classifier} />
        </div>
      </div>
    </section>
  );
}

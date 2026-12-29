import { useEffect, useRef, useState } from "react";

/**
 * A chart in which the visitor points at one item with a mouse, a finger or the arrow keys. Screen readers get it as a
 * slider and read each value. `edge` is for lines, which have a point on each edge; bars fill equal slots. `keep` leaves
 * the last choice on screen.
 */
export function Pointable({
  label,
  count,
  describe,
  onPoint,
  start = 0,
  edge = false,
  keep = false,
  className,
  children,
}: {
  label: string;
  count: number;
  describe: (index: number) => string;
  onPoint: (index: number | null) => void;
  start?: number;
  edge?: boolean;
  keep?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(start);
  const [shown, setShown] = useState(false);

  const choose = (next: number) => {
    const chosen = Math.max(0, Math.min(count - 1, next));
    setIndex(chosen);
    setShown(true);
    onPoint(chosen);
  };
  const hide = () => {
    if (keep) return;
    setShown(false);
    onPoint(null);
  };
  const point = (event: React.PointerEvent) => {
    const { left, width } = event.currentTarget.getBoundingClientRect();
    const position = (event.clientX - left) / width;
    choose(edge ? Math.round(position * (count - 1)) : Math.floor(position * count));
  };

  // A finger always "leaves" when lifted, so touch waits for a tap elsewhere.
  useEffect(() => {
    if (!shown || keep) return;
    const away = (event: PointerEvent) => {
      if (box.current?.contains(event.target as Node)) return;
      setShown(false);
      onPoint(null);
    };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [shown, keep, onPoint]);

  return (
    <div
      ref={box}
      className={className}
      tabIndex={0}
      role="slider"
      aria-label={label}
      aria-valuemin={1}
      aria-valuemax={count}
      aria-valuenow={index + 1}
      aria-valuetext={describe(index)}
      onPointerMove={point}
      onPointerDown={point}
      onPointerLeave={(event) => event.pointerType === "mouse" && hide()}
      onFocus={(event) => event.currentTarget.matches(":focus-visible") && choose(index)}
      onBlur={hide}
      onKeyDown={(event) => {
        if (event.key === "Escape") hide();
        const steps: Record<string, number> = {
          ArrowLeft: index - 1,
          ArrowDown: index - 1,
          ArrowRight: index + 1,
          ArrowUp: index + 1,
          Home: 0,
          End: count - 1,
        };
        if (!(event.key in steps)) return;
        event.preventDefault();
        choose(steps[event.key]);
      }}
    >
      {children}
    </div>
  );
}

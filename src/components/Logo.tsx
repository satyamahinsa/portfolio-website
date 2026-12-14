/**
 * Personal logo: a single-stroke geometric "S" in a navy circle.
 * - One unbroken line: consistency and focus.
 * - Two balanced arcs: logic and creativity, research and real-world work.
 * - The light-blue dot: the spark, the first idea that starts every project.
 * The same artwork is used for the browser tab (src/app/icon.svg, favicon.ico, apple-icon.png).
 */
export function Logo({ className = "size-8", title }: { className?: string; title?: string }) {
  return (
    <svg
      viewBox="0 0 100 100"
      className={className}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <circle cx="50" cy="50" r="50" fill="#142f74" />
      <path
        d="M64 34 A15 15 0 1 0 50 50 A15 15 0 1 1 36 66"
        fill="none"
        stroke="#ffffff"
        strokeWidth="9"
        strokeLinecap="round"
      />
      <circle cx="64" cy="34" r="4.5" fill="#8fb0ff" />
    </svg>
  );
}

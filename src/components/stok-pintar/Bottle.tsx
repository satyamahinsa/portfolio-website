// A bottle partly filled with capsules, drawn for the hero.

const colors = { green: "var(--fresh)", white: "#fff", blue: "var(--accent)", yellow: "#ffd166" };

// x, y, turn in degrees, and colour of each capsule.
const capsules: [number, number, number, keyof typeof colors][] = [
  [73, 454, 7, "green"],
  [138, 460, 29, "white"],
  [188, 457, -7, "blue"],
  [260, 450, -18, "green"],
  [313, 455, 22, "yellow"],
  [377, 456, 31, "green"],
  [95, 423, -7, "blue"],
  [156, 417, 14, "green"],
  [222, 416, 11, "yellow"],
  [282, 415, -21, "green"],
  [351, 423, 18, "white"],
  [406, 416, -38, "blue"],
  [64, 381, -11, "yellow"],
  [128, 380, -1, "green"],
  [193, 381, 31, "white"],
  [260, 388, -12, "blue"],
  [314, 381, 11, "green"],
  [378, 378, 8, "yellow"],
  [100, 344, -20, "white"],
  [160, 343, 4, "blue"],
  [222, 351, 37, "green"],
  [280, 351, 5, "yellow"],
  [343, 346, 7, "green"],
  [408, 349, 2, "white"],
  [66, 313, 22, "green"],
  [137, 308, -31, "yellow"],
  [192, 306, 7, "green"],
  [256, 306, 32, "white"],
  [324, 312, 8, "blue"],
  [380, 315, -37, "green"],
];

export function Bottle({ className }: { className?: string }) {
  return (
    <svg viewBox="50 10 360 474" aria-hidden className={className}>
      <clipPath id="bottle-inside">
        <path d="M62 446V190q0-46 46-46h244q46 0 46 46v256q0 26-26 26H88q-26 0-26-26z" />
      </clipPath>
      <path d="M54 446V190q0-54 54-54h244q54 0 54 54v256q0 34-34 34H88q-34 0-34-34z" fill="var(--glass)" stroke="var(--fresh)" strokeWidth="4" />
      <g clipPath="url(#bottle-inside)">
        {capsules.map(([x, y, turn, color]) => (
          <g key={`${x}-${y}`} transform={`translate(${x} ${y}) rotate(${turn})`}>
            <rect x="-32" y="-14" width="64" height="28" rx="14" fill="#fff" />
            <path d="M0-14h18a14 14 0 0 1 0 28H0z" fill={colors[color]} />
            <rect x="-20" y="-9" width="26" height="5" rx="2.5" fill="#0a0a0b" opacity=".1" />
          </g>
        ))}
      </g>
      <rect x="112" y="106" width="236" height="34" rx="8" fill="var(--fresh-deep)" />
      <rect x="92" y="14" width="276" height="96" rx="20" fill="var(--fresh)" />
      <path
        d="M122 34v56M146 34v56M170 34v56M194 34v56M218 34v56M242 34v56M266 34v56M290 34v56M314 34v56M338 34v56"
        stroke="var(--fresh-deep)"
        strokeWidth="5"
        strokeLinecap="round"
        opacity=".55"
      />
      <rect x="82" y="176" width="14" height="120" rx="7" fill="#fff" opacity=".28" />
    </svg>
  );
}

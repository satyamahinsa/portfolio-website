"use client";

import { Check, CircleQuestionMark, X } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";

/** Whether your bin is the model's bin. An unsure model has no right or wrong answer. */
export type Verdict = "right" | "wrong" | "unsure";

const looks = {
  right: { Icon: Check, circle: "bg-green-700 dark:bg-green-400 text-white dark:text-black", text: "text-green-700 dark:text-green-400", says: "Correct!" },
  wrong: { Icon: X, circle: "bg-red-700 dark:bg-red-400 text-white dark:text-black", text: "text-red-700 dark:text-red-400", says: "Wrong bin" },
  unsure: { Icon: CircleQuestionMark, circle: "bg-amber-800 text-white dark:bg-amber-300 dark:text-black", text: "text-amber-900 dark:text-amber-200", says: "Not sure" },
};

// Where each piece of confetti flies, from the rim of the bin. Fixed numbers, so every render agrees.
const confetti = Array.from({ length: 18 }, (_, i) => {
  const angle = -Math.PI / 2 + ((i - 8.5) / 8.5) * 1.15;
  const reach = 70 + ((i * 37) % 50);
  return { x: Math.cos(angle) * reach, y: Math.sin(angle) * reach, turn: (i % 2 ? 1 : -1) * (160 + i * 12), color: ["bg-green-500", "bg-accent", "bg-amber-400"][i % 3] };
});

/** The mark that pops up over the bin the photo fell into. */
export function Mark({ verdict }: { verdict: Verdict }) {
  const reducedMotion = useReducedMotion();
  const { Icon, circle } = looks[verdict];
  return (
    <span aria-hidden className="absolute left-1/2 top-0">
      {verdict === "right" &&
        !reducedMotion &&
        confetti.map((c, i) => (
          <motion.span
            key={i}
            className={`absolute -ml-1 h-2.5 w-1.5 rounded-[2px] ${c.color}`}
            initial={{ x: 0, y: -20, opacity: 1, rotate: 0 }}
            animate={{ x: [0, c.x, c.x * 1.25], y: [-20, c.y - 20, c.y + 60], opacity: [1, 1, 0], rotate: c.turn }}
            transition={{ duration: 1.2, times: [0, 0.4, 1], ease: ["easeOut", "easeIn"] }}
          />
        ))}
      <motion.span
        className={`absolute -left-4 -top-20 grid size-8 place-items-center rounded-full shadow-[0_4px_12px_rgb(10_20_50/0.25)] ${circle}`}
        initial={reducedMotion ? false : { scale: 0, y: 24 }}
        animate={{ scale: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 480, damping: 16 }}
      >
        <Icon className="size-5" strokeWidth={3} />
      </motion.span>
    </span>
  );
}

/** The same answer in words, on the floor in front of the bins. The status line above the court reads it out. */
export function Words({ verdict, answer }: { verdict: Verdict; answer: string }) {
  const reducedMotion = useReducedMotion();
  const { text, says } = looks[verdict];
  return (
    <motion.div
      aria-hidden
      className="pointer-events-none absolute inset-x-4 top-[57%] z-30 -mt-8 text-center"
      initial={reducedMotion ? false : { opacity: 0, scale: 0.7 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ type: "spring", stiffness: 380, damping: 18, delay: 0.08 }}
    >
      <p className={`text-3xl font-semibold tracking-tight sm:text-4xl ${text}`}>{says}</p>
      <p className="mt-1 text-sm text-muted">{verdict === "right" ? `The model says ${answer} too.` : verdict === "wrong" ? `The model says ${answer}.` : "The model can't tell, so nothing is right or wrong."}</p>
    </motion.div>
  );
}

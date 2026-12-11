/**
 * Pose-to-pose animation helpers (VIRAL_PLAYBOOK 10.19, "olhar de diretor de animação").
 * Everything is a pure function of time, so it renders deterministically in Remotion.
 *
 * - keyed():  key poses with an easing per segment, holding the pose before the first / after the last key.
 *             Use it instead of a continuous sine for any acted motion (sine is only for breathing and cycles).
 * - "back":   overshoot easing: the pose passes its mark and comes back (snap of a head turn, arms opening).
 * - settle(): damped wobble after an event (follow-through: the head and arms keep going after the body stops).
 * - lag:      sample the same track a few frames late (overlap): keyed(t - 0.08, keys).
 * - handheld(): small deterministic camera shake for panic and running shots.
 */
export type Ease = "io" | "in" | "out" | "back" | "lin";
/** [time in seconds, values, easing used to ARRIVE at this key] */
export type Key = [number, number[], Ease?];

export const easeIO = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
export const easeIn = (x: number) => x * x * x;
export const easeOut = (x: number) => 1 - (1 - x) ** 3;
export const backOut = (x: number, s = 1.9) => 1 + (s + 1) * (x - 1) ** 3 + s * (x - 1) ** 2;

const ease = (e: Ease | undefined, x: number) =>
  e === "in" ? easeIn(x) : e === "out" ? easeOut(x) : e === "back" ? backOut(x) : e === "lin" ? x : easeIO(x);

export const keyed = (t: number, keys: Key[]): number[] => {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [t1, v1, e] = keys[i];
    if (t <= t1) {
      const [t0, v0] = keys[i - 1];
      const k = ease(e, (t - t0) / Math.max(1e-6, t1 - t0));
      return v0.map((a, j) => a + (v1[j] - a) * k);
    }
  }
  return keys[keys.length - 1][1];
};
/** single-value track */
export const key1 = (t: number, keys: [number, number, Ease?][]) => keyed(t, keys.map(([a, b, c]) => [a, [b], c] as Key))[0];

/** damped wobble that starts at `at` (amplitude amp, frequency in rad/s, decay per second) */
export const settle = (t: number, at: number, amp: number, freq = 11, decay = 7) => {
  const d = t - at;
  return d < 0 ? 0 : amp * Math.sin(d * freq) * Math.exp(-d * decay);
};

/** deterministic handheld shake: returns [dx, dy, dz] */
export const handheld = (t: number, amp: number, seed = 0): [number, number, number] => [
  (Math.sin(t * 7.3 + seed) * 0.6 + Math.sin(t * 13.1 + seed * 2) * 0.4) * amp,
  (Math.sin(t * 9.7 + seed * 3) * 0.6 + Math.sin(t * 17.3 + seed) * 0.4) * amp * 0.8,
  Math.sin(t * 5.1 + seed * 5) * amp * 0.4,
];

/**
 * A jump with anticipation and landing: crouch (squash) → stretch on take-off → air → squash on landing → settle.
 * u = time inside the cycle. Returns height, squash (+ = squashed, - = stretched) and how high the arms go (0..1).
 */
export const jumpCycle = (u: number, h: number, air = 0.42): { y: number; sq: number; arms: number } => {
  const t0 = 0.12; // take-off
  const t1 = t0 + air; // landing
  const y = u > t0 && u < t1 ? Math.sin(((u - t0) / air) * Math.PI) * h : 0;
  const sq = key1(u, [
    [0, 0],
    [0.09, 0.13, "out"],
    [t0, -0.08, "in"],
    [t0 + air * 0.5, 0, "io"],
    [t1, -0.04, "in"],
    [t1 + 0.06, 0.12, "out"],
    [t1 + 0.24, 0, "io"],
  ]);
  const arms = key1(u, [
    [0, 0.25],
    [0.09, 0, "out"],
    [t0 + 0.06, 1, "back"],
    [t1, 0.85],
    [t1 + 0.12, 0.3, "io"],
  ]);
  return { y, sq, arms };
};

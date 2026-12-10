// Synthesised cartoon comedy sounds (no samples, no licences). Pairs with src/components/three/CartoonFx.tsx.
// const fx = cartoonSfx({ SR, add, pan }); fx.smack(12.3)
export function cartoonSfx({ SR, add, pan }) {
  let seed = 4242;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296) * 2 - 1;
  /** freq(u, t) in Hz, env(t, u) in 0..1, harmonics = amplitude of partial 1, 2, 3... */
  const voice = (t0, dur, amp, freq, env, harm = [1], p = 0) => {
    const [gl, gr] = pan(p);
    let ph = 0;
    for (let k = 0; k < dur * SR; k++) {
      const t = k / SR;
      const u = t / dur;
      ph += (2 * Math.PI * freq(u, t)) / SR;
      let s = 0;
      for (let h = 0; h < harm.length; h++) s += harm[h] * Math.sin(ph * (h + 1));
      s *= amp * env(t, u) * Math.min(1, t / 0.003, (dur - t) / 0.004);
      add(Math.floor(t0 * SR) + k, s * gl, s * gr);
    }
  };
  const noise = (t0, dur, amp, lp, decay, p = 0) => {
    const [gl, gr] = pan(p);
    let y = 0;
    for (let k = 0; k < dur * SR; k++) {
      y += lp * (rnd() - y);
      const s = y * amp * Math.exp((-k / SR) * decay);
      add(Math.floor(t0 * SR) + k, s * gl, s * gr);
    }
  };
  const fx = {
    /** slide whistle between two pitches */
    whistle: (t, dur, f0, f1, amp = 0.12, p = 0) => voice(t, dur, amp, (u, s) => f0 * (f1 / f0) ** u * (1 + 0.018 * Math.sin(s * 2 * Math.PI * 7)), (s, u) => Math.min(1, s / 0.03, (1 - u) / 0.08), [1, 0.12, 0.06], p),
    /** the "PA!": dry slap + body */
    smack: (t, amp = 0.5, p = 0) => {
      noise(t, 0.12, amp * 1.5, 0.75, 42, p);
      noise(t + 0.012, 0.09, amp * 0.8, 0.5, 55, p);
      voice(t, 0.2, amp * 0.8, (u) => 210 - 130 * Math.min(1, u * 2), (s) => Math.exp(-s * 20), [1, 0.35], p);
    },
    /** hollow wooden head knock */
    bonk: (t, amp = 0.35, p = 0) => {
      voice(t, 0.22, amp, (u) => 560 - 60 * u, (s) => Math.exp(-s * 24), [1, 0, 0.3], p);
      voice(t, 0.12, amp * 0.5, () => 1370, (s) => Math.exp(-s * 45), [1], p);
      noise(t, 0.02, amp * 0.5, 0.5, 120, p);
    },
    /** jaw-harp spring */
    boing: (t, amp = 0.16, f = 170, dur = 0.7, p = 0) => voice(t, dur, amp, (u, s) => f * (1 + 0.35 * u) * (1 + 0.28 * Math.sin(s * 2 * Math.PI * 13) * Math.exp(-s * 2)), (s) => Math.exp(-s * 5), [1, 0.6, 0.45, 0.3, 0.18], p),
    /** rubber "yoink" */
    yoink: (t, amp = 0.2, p = 0) => {
      voice(t, 0.2, amp, (u) => 260 * 3.6 ** (u * u), (s, u) => 0.5 + 0.5 * u, [1, 0.4, 0.25], p);
      fx.boing(t + 0.2, amp * 0.6, 260, 0.35, p);
    },
    plop: (t, amp = 0.2, p = 0) => voice(t, 0.09, amp, (u) => 320 + 700 * u * u, (s) => Math.exp(-s * 18), [1], p),
    /** feet spinning on the spot before a cartoon run */
    scramble: (t, dur, amp = 0.16) => {
      for (let k = 0, s = 0; s < dur; k++, s += 0.052) voice(t + s, 0.08, amp, (u) => (k % 2 ? 330 : 430) * (1 + (0.35 * s) / dur) - 80 * u, (x) => Math.exp(-x * 38), [1, 0.25], k % 2 ? 0.3 : -0.3);
    },
    /** rubber-sole brake */
    skid: (t, amp = 0.07, p = 0) => voice(t, 0.24, amp, (u, s) => 1500 - 450 * u + 60 * Math.sin(s * 2 * Math.PI * 38), (s, u) => 1 - u * 0.6, [1, 0.5, 0.2], p),
    /** dizzy birds */
    birds: (t, dur, amp = 0.05) => {
      for (let k = 0, s = 0; s < dur - 0.12; k++, s += k % 3 === 0 ? 0.26 : 0.14) voice(t + s, 0.1, amp, (u) => 2500 + (k % 2 ? 900 : 1300) * Math.sin(u * Math.PI), (x, u) => Math.sin(u * Math.PI), [1, 0.1], Math.sin(s * 4) * 0.7);
    },
    /** cartoon splash: plunge + spray + bubbles */
    splash: (t, amp = 0.4, p = 0) => {
      noise(t, 0.9, amp * 1.2, 0.35, 5, p);
      voice(t, 0.3, amp * 0.8, (u) => 180 - 110 * u, (s) => Math.exp(-s * 11), [1, 0.3], p);
      for (let k = 0; k < 5; k++) fx.plop(t + 0.35 + k * 0.1 + Math.abs(rnd()) * 0.03, amp * 0.28, p + rnd() * 0.3);
    },
  };
  return fx;
}

// CSS keyframe animation framing shared by every card.
// Each element gets a positive animation-delay (so the first cycle builds after
// the page loads) and fill-mode "both" (so it stays at 0% / hidden during that
// delay). All elements clear at the same absolute time (CLEAR_START) so the
// card resets together, then replays on a 10-14s loop.

export const DEFAULT_PERIOD = 13;
export const CLEAR_START = 11.5;
export const CLEAR_DUR = 0.45;
const STEP = 0.06;

const KINDS = {
  pop: {
    from: "opacity:0;transform:scale(.25)",
    peak: "opacity:1;transform:scale(1.1)",
    rest: "opacity:1;transform:scale(1)",
    out: "opacity:0;transform:scale(.55)",
  },
  flip: {
    from: "opacity:0;transform:scaleX(.06)",
    peak: "opacity:1;transform:scaleX(1.05)",
    rest: "opacity:1;transform:scaleX(1)",
    out: "opacity:0;transform:scaleX(.06)",
  },
  fade: {
    from: "opacity:0;transform:translateY(6px)",
    peak: "opacity:1;transform:translateY(0px)",
    rest: "opacity:1;transform:translateY(0px)",
    out: "opacity:0;transform:translateY(0px)",
  },
  drop: {
    from: "opacity:0;transform:translateY(-16px)",
    peak: "opacity:1;transform:translateY(2px)",
    rest: "opacity:1;transform:translateY(0px)",
    out: "opacity:0;transform:translateY(0px)",
  },
  appear: {
    from: "opacity:0",
    peak: "opacity:1",
    rest: "opacity:1",
    out: "opacity:0",
  },
};

export class Timeline {
  constructor(period = DEFAULT_PERIOD, clearStart = CLEAR_START) {
    this.period = period;
    this.clearStart = Math.min(clearStart, period - 1.4);
    this.buckets = new Map();
  }

  add(start, kind = "pop") {
    if (!KINDS[kind]) kind = "pop";
    const clamped = Math.max(0, Math.min(start, this.clearStart - 1.8));
    const s = Math.round(clamped / STEP) * STEP;
    const key = `${kind}:${s.toFixed(2)}`;
    let bucket = this.buckets.get(key);
    if (!bucket) {
      bucket = { name: `k${this.buckets.size}`, s, kind };
      this.buckets.set(key, bucket);
    }
    return bucket.name;
  }

  css() {
    if (!this.buckets.size) return "";
    const p = this.period;
    const lines = [".anim{transform-box:fill-box;transform-origin:center}"];
    for (const bucket of this.buckets.values()) {
      const { name, s, kind } = bucket;
      const k = KINDS[kind];
      const hold = ((this.clearStart - s) / p) * 100;
      const out = ((this.clearStart + CLEAR_DUR - s) / p) * 100;
      const holdPct = Math.max(10, hold).toFixed(2);
      const outPct = Math.max(12, out).toFixed(2);
      lines.push(
        `.${name}{transform-box:fill-box;transform-origin:center;animation:${name} ${p}s cubic-bezier(.2,.75,.3,1) ${s.toFixed(2)}s infinite both}`
      );
      lines.push(
        `@keyframes ${name}{0%{${k.from}}4.5%{${k.peak}}6.5%{${k.rest}}${holdPct}%{${k.rest}}${outPct}%{${k.out}}100%{${k.out}}}`
      );
    }
    return lines.join("\n");
  }
}

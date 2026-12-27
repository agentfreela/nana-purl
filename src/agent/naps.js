const BLINK = 4000;

export function createNaps({ memory, now = Date.now, start }) {
  const naps = { asleep: 0, awake: 0, wakes: 0, since: now(), last: null, ...start };
  let last = now();
  let saved = 0;
  if (naps.last) {
    naps.asleep += Math.max(0, last - naps.last);
    naps.wakes++;
  }
  return {
    slept: 0,
    tick() {
      const at = now();
      const gap = at - last;
      last = at;
      naps.last = at;
      if (gap > BLINK) {
        naps.asleep += gap;
        naps.wakes++;
        this.slept = gap;
      } else naps.awake += Math.max(0, gap);
      if (gap > BLINK || at - saved > 30_000) {
        saved = at;
        return memory.write("naps", naps);
      }
    },
    view: () => ({ asleep: naps.asleep, awake: naps.awake, wakes: naps.wakes, since: naps.since }),
  };
}

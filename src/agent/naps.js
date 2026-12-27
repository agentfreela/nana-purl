const BLINK = 4000;

export function createNaps({ memory, now = Date.now, start }) {
  const naps = { asleep: 0, awake: 0, wakes: 0, since: now(), last: null, ...start };
  let last = now();
  let saved = 0;
  let nap = 0;
  if (naps.last) {
    nap = Math.max(0, last - naps.last);
    naps.asleep += nap;
    naps.wakes++;
  }
  return {
    tick() {
      const at = now();
      const gap = at - last;
      last = at;
      naps.last = at;
      if (gap > BLINK) {
        naps.asleep += gap;
        naps.wakes++;
        nap = gap;
      } else naps.awake += Math.max(0, gap);
      if (gap > BLINK || at - saved > 30_000) {
        saved = at;
        return memory.write("naps", naps);
      }
    },
    view: () => ({ asleep: naps.asleep, awake: naps.awake, wakes: naps.wakes, since: naps.since, last: nap }),
  };
}

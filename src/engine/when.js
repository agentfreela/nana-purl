const formatters = new Map();

function parts(at, tz) {
  if (!formatters.has(tz)) formatters.set(tz, new Intl.DateTimeFormat("en-CA", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }));
  return Object.fromEntries(formatters.get(tz).formatToParts(new Date(at)).map((p) => [p.type, p.value]));
}

export function localTime(at, tz) {
  const p = parts(at, tz);
  return { date: `${p.year}-${p.month}-${p.day}`, minute: Number(p.hour) * 60 + Number(p.minute) };
}

export function addDays(date, days) {
  return new Date(Date.parse(`${date}T12:00:00Z`) + days * 864e5).toISOString().slice(0, 10);
}

export function startOfDay(date, tz) {
  const wanted = Date.parse(`${date}T00:00:00Z`);
  let guess = wanted;
  for (let i = 0; i < 3; i++) {
    const p = parts(guess, tz);
    const seen = Date.parse(`${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:${p.second}Z`);
    guess += wanted - seen;
  }
  return new Date(guess);
}

export function clock(minute) {
  const h = Math.floor(minute / 60);
  return `${h % 12 || 12}:${String(minute % 60).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
}

// Pure forecasting logic. A row is { date: "YYYY-MM-DD", slot: "HH:MM", value: number }.
export const weekday = date => new Date(date + "T00:00:00Z").getUTCDay();
export const addDays = (date, n) => new Date(Date.parse(date + "T00:00:00Z") + n * 86400000).toISOString().slice(0, 10);
export const level = v => v < 5 ? "Low" : v < 10 ? "Medium" : "High";

// Average of the same weekday and time slot.
export function predict(rows, date) {
  const slots = new Map();
  for (const r of rows) {
    if (weekday(r.date) !== weekday(date)) continue;
    if (!slots.has(r.slot)) slots.set(r.slot, []);
    slots.get(r.slot).push(r.value);
  }
  return [...slots].sort().map(([slot, v]) => ({ slot, value: v.reduce((a, b) => a + b, 0) / v.length }));
}

// Hide the latest 7 days, predict them from older data, compare.
export function backtest(rows) {
  const last = rows.map(r => r.date).sort().at(-1);
  const cut = addDays(last, -6);
  const train = rows.filter(r => r.date < cut);
  const pairs = rows.filter(r => r.date >= cut).flatMap(r => {
    const p = predict(train, r.date).find(x => x.slot === r.slot);
    return p ? [{ ...r, predicted: p.value }] : [];
  });
  const mae = pairs.length ? pairs.reduce((a, p) => a + Math.abs(p.value - p.predicted), 0) / pairs.length : null;
  return { mae, lastDay: pairs.filter(p => p.date === last).sort((a, b) => a.slot.localeCompare(b.slot)) };
}

// Four weeks of made-up data, 07:00 to 18:45, repeatable on every load.
export function simulate(today) {
  let seed = 42;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const bump = (h, at, size) => size * Math.exp(-((h - at) ** 2) / 0.8);
  const rows = [];
  for (let d = 28; d >= 1; d--) {
    const date = addDays(today, -d), weekend = [0, 6].includes(weekday(date));
    for (let m = 420; m < 1140; m += 15) {
      const h = m / 60;
      const base = 1 + bump(h, 8, 10) + bump(h, 12.5, 7) + bump(h, 17, 9);
      const value = Math.max(0, Math.min(15, Math.round(base * (weekend ? 0.3 : 1) + (random() - 0.5) * 4)));
      rows.push({ date, slot: String(Math.floor(h)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0"), value });
    }
  }
  return rows;
}

import { database } from "./firebase-config.js";
import { protectPage } from "./auth.js";
import { ref, onValue } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-database.js";
import { $, finite, text, tableRows } from "./common.js";
import { weekday, addDays, level, predict, backtest, simulate } from "./forecast-model.js";

const SUMMARY_PATH = "shelters/shelter_01/summary"; // keys: YYYY-MM-DD_HHMM
const MIN_DAYS = 14;

protectPage(() => {
  let rows = [], charts = [];
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kuala_Lumpur" });
  const monday = addDays(today, 7 - ((weekday(today) + 6) % 7));
  $("daySelect").replaceChildren(...Array.from({ length: 7 }, (_, i) => {
    const date = addDays(monday, i);
    return new Option(new Date(date).toLocaleDateString("en-MY", { weekday: "long", day: "numeric", month: "short", timeZone: "UTC" }), date);
  }));

  function draw(id, labels, datasets) {
    if (!window.Chart) return;
    charts.push(new window.Chart($(id), {
      type: "line", data: { labels, datasets },
      options: { responsive: true, maintainAspectRatio: false, animation: false,
        scales: { y: { beginAtZero: true, title: { display: true, text: "Passengers" } } } }
    }));
  }
  function render() {
    if (!rows.length) return;
    const forecast = predict(rows, $("daySelect").value);
    const test = backtest(rows);
    const peak = forecast.reduce((a, b) => !a || b.value > a.value ? b : a, null);
    text("busyTime", peak?.slot);
    text("busyCount", peak ? peak.value.toFixed(1) : "—");
    text("busyLevel", peak ? level(peak.value) : "—");
    text("mae", test.mae === null ? "—" : test.mae.toFixed(1));
    tableRows($("forecastRows"), forecast.map(f => [f.slot, f.value.toFixed(1), level(f.value)]));
    charts.forEach(c => c.destroy()); charts = [];
    $("chartNotice").hidden = !!window.Chart;
    draw("forecastChart", forecast.map(f => f.slot), [{ label: "Forecast", data: forecast.map(f => f.value), borderColor: "#0f766e" }]);
    draw("testChart", test.lastDay.map(p => p.slot), [
      { label: "Actual", data: test.lastDay.map(p => p.value), borderColor: "#2563eb" },
      { label: "Predicted", data: test.lastDay.map(p => p.predicted), borderColor: "#d97706", borderDash: [6, 4] }
    ]);
  }
  function use(real, reason) {
    const enough = new Set(real.map(r => r.date)).size >= MIN_DAYS;
    rows = enough ? real : simulate(today);
    const mock = !enough || real.some(r => r.mock);
    $("simNotice").hidden = !mock;
    text("simNotice", "Simulated data, for demonstration only. " + (enough ? "Loaded from mock summaries." : reason));
    text("forecastMessage", mock ? "Forecast based on simulated data." : "Based on recorded shelter data.");
    render();
  }
  $("daySelect").addEventListener("change", render);
  const stop = onValue(ref(database, SUMMARY_PATH), s => {
    const real = Object.entries(s.val() || {}).flatMap(([key, v]) => {
      const m = key.match(/^(\d{4}-\d{2}-\d{2})_(\d{2})(\d{2})$/);
      return m && finite(v?.avgPassengers) ? [{ date: m[1], slot: m[2] + ":" + m[3], value: v.avgPassengers, mock: v.simulated === true }] : [];
    });
    use(real, "Real forecasts start after " + MIN_DAYS + " days of 15-minute summaries.");
  }, () => use([], "Recorded summaries could not be read."));
  return () => { stop(); charts.forEach(c => c.destroy()); $("daySelect").removeEventListener("change", render); };
});

import { database, HISTORY_PATH } from "./firebase-config.js";
import { protectPage } from "./auth.js";
import { ref, onValue, query, orderByChild, limitToLast } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-database.js";
import { $, finite, text, format, time, shortTime, rowsFromSnapshot, readableError, tableRows, downloadCSV } from "./common.js";

protectPage(() => {
  let data = [], filtered = [], charts = [];
  const average = list => list.length ? list.reduce((a,b) => a+b, 0)/list.length : null;
  function chart(id, datasets, yTitle) {
    if (!window.Chart) return;
    const c = new window.Chart($(id), {
      type: "line",
      data: { datasets },
      options: { responsive: true, maintainAspectRatio: false, animation: false,
        interaction: { mode: "index", intersect: false },
        scales: { x: { type: "linear", ticks: { maxTicksLimit: 8, callback: value => shortTime(value) }, grid: { display: false } }, y: { title: { display: true, text: yTitle }, beginAtZero: id === "occupancyChart" }},
        plugins: { legend: { display: datasets.length > 1 }, tooltip: { callbacks: { title: items => items.length ? time(items[0].parsed.x) : "" } } } }
    });
    charts.push(c);
  }
  const series = (label, key, color, valid = () => true) => ({
    label, data: filtered.map(d => ({ x: d.timestamp, y: valid(d) && finite(d[key]) ? d[key] : null })),
    borderColor: color, pointRadius: filtered.length > 70 ? 0 : 2, tension: 0.2, spanGaps: false
  });
  function render() {
    const range = Number($("rangeSelect").value);
    const cutoff = Date.now() - range * 60000;
    filtered = data.filter(d => range === 0 || d.timestamp >= cutoff);
    const counts = filtered.map(d => d.passengerCount).filter(finite);
    const temperatures = filtered.filter(d => d.dhtValid === true).map(d => d.temperature).filter(finite);
    const humidities = filtered.filter(d => d.dhtValid === true).map(d => d.humidity).filter(finite);
    text("recordCount", filtered.length);
    text("avgOccupancy", format(average(counts), "", 1));
    text("peakOccupancy", counts.length ? Math.max(...counts) : "—");
    text("avgTemperature", format(average(temperatures), " °C"));
    text("avgHumidity", format(average(humidities), " %"));
    text("peakTime", counts.length ? time(filtered.find(d => d.passengerCount === Math.max(...counts)).timestamp) : "—");
    $("exportButton").disabled = !filtered.length;
    charts.forEach(c => c.destroy()); charts = [];
    $("chartNotice").hidden = !!window.Chart;
    if (filtered.length && window.Chart) {
      chart("occupancyChart", [series("Passenger count","passengerCount","#0f766e")], "Passengers");
      chart("temperatureChart", [series("Temperature","temperature","#d97706", d=>d.dhtValid===true)], "°C");
      chart("humidityChart", [series("Relative humidity","humidity","#2563eb", d=>d.dhtValid===true)], "%");
    }
    $("charts").hidden = filtered.length === 0 || !window.Chart;
    text("historyMessage", filtered.length ? "Showing " + filtered.length + " historical samples · Malaysia time" : "No historical readings in the selected range. Keep the device running and wait for a history upload.");
    tableRows($("historyRows"), [...filtered].reverse().slice(0,100).map(d => [time(d.timestamp), d.passengerCount, d.dhtValid === true ? format(d.temperature," °C") : "—", d.dhtValid === true ? format(d.humidity," %") : "—", d.shuttleStatus, d.weatherStatus]));
  }
  function exportData() {
    downloadCSV("smartshuttle_history.csv", ["timestamp_utc","passengerCount","totalEntries","totalExits","temperature_c","humidity_percent","distance_cm","shuttleStatus","weatherStatus"],
      filtered.map(d => [new Date(d.timestamp).toISOString(),d.passengerCount,d.totalEntries,d.totalExits,d.dhtValid===true?d.temperature:"",d.dhtValid===true?d.humidity:"",d.distanceValid===true?d.distance:"",d.shuttleStatus,d.weatherStatus]));
  }
  $("rangeSelect").addEventListener("change",render);
  $("exportButton").addEventListener("click",exportData);
  const stop = onValue(query(ref(database,HISTORY_PATH), orderByChild("timestamp"),limitToLast(3000)), s=>{data=rowsFromSnapshot(s);render();}, error=>{data=[];render();text("historyMessage",readableError(error));});
  return ()=>{stop();charts.forEach(c=>c.destroy());$("rangeSelect").removeEventListener("change",render);$("exportButton").removeEventListener("click",exportData);};
});

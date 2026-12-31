import { database, LIVE_PATH, EVENTS_PATH } from "./firebase-config.js";
import { protectPage } from "./auth.js";
import { ref, onValue, query, orderByChild, limitToLast } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-database.js";
import { $, finite, text, format, bool, time, rowsFromSnapshot, readableError, eventDescription, tableRows } from "./common.js";

protectPage(() => {
  let connected = false, timestamp = null, offset = 0, readFailed = false;
  const OFFLINE_THRESHOLD = 15000;
  function updateStatus() {
    const age = Date.now() + offset - timestamp;
    const online = connected && !readFailed && finite(timestamp) && age >= -5000 && age <= OFFLINE_THRESHOLD;
    const label = readFailed ? "Read denied / failed" : !connected ? "Dashboard disconnected" : timestamp === null ? "Waiting for sensor data" : online ? "Device online" : "Device offline / stale";
    text("deviceStatus", label);
    $("deviceStatus").dataset.state = online ? "online" : "offline";
    $("staleNotice").hidden = online || timestamp === null;
  }

  function render(data) {
    timestamp = finite(data.timestamp) && data.timestamp > 0 ? data.timestamp : null;
    const count = finite(data.passengerCount) ? data.passengerCount : null;
    const capacity = finite(data.maxCapacity) && data.maxCapacity > 0 ? data.maxCapacity : null;
    const pct = count !== null && capacity !== null ? count / capacity * 100 : null;
    text("occupancy", (count ?? "—") + " / " + (capacity ?? "—"));
    text("occupancyPct", pct === null ? "Unavailable" : pct.toFixed(0) + "% occupied");
    $("occupancyBar").style.width = (pct === null ? 0 : Math.min(100, Math.max(0, pct))) + "%";
    const color = ["GREEN", "YELLOW", "RED"].includes(data.ledStatus) ? data.ledStatus.toLowerCase() : "unknown";
    $("occupancyBar").dataset.color = color;
    for (const c of ["green", "yellow", "red"]) $("led-" + c).classList.toggle("lit", c === color);
    text("ledStatus", data.ledStatus);
    text("shelterStatus", data.shelterStatus);
    text("totalEntries", data.totalEntries);
    text("totalExits", data.totalExits);
    text("shuttleStatus", data.shuttleStatus);
    text("distance", data.distanceValid === true ? format(data.distance, " cm") : "Unavailable");
    text("passengerDemand", bool(data.passengerDemand, "Active", "Inactive"));
    text("motionDetected", data.pirReady === false ? "Warming up" : data.pirReady === true ? bool(data.motionDetected, "Detected", "No motion") : "Unavailable");
    text("recentMotion", data.pirReady === true ? bool(data.recentMotion, "Recent motion", "No recent motion") : "Not ready");
    text("temperature", data.dhtValid === true ? format(data.temperature, " °C") : "Unavailable");
    text("humidity", data.dhtValid === true ? format(data.humidity, " %") : "Unavailable");
    text("weatherStatus", data.rainInitialized === true ? data.weatherStatus : data.rainInitialized === false ? "Checking" : "Unavailable");
    text("ir1", bool(data.ir1Detected, "Detected", "Clear"));
    text("ir2", bool(data.ir2Detected, "Detected", "Clear"));
    text("rssi", format(data.wifiRSSI, " dBm", 0));
    text("uptime", format(data.uptime, " s", 0));
    text("lastUpdated", time(timestamp));
    text("rawData", Object.keys(data).length ? JSON.stringify(data, null, 2) : "No live data");
    updateStatus();
  }
  const stopOffset = onValue(ref(database, ".info/serverTimeOffset"), s => { offset = finite(s.val()) ? s.val() : 0; updateStatus(); });
  const stopConnection = onValue(ref(database, ".info/connected"), s => { connected = s.val() === true; updateStatus(); });
  const stopLive = onValue(ref(database, LIVE_PATH), s => {
    readFailed = false;
    if (!s.exists()) { render({}); text("databaseMessage", "No live record at " + LIVE_PATH + ". Keep the ESP32 running."); }
    else { render(s.val()); text("databaseMessage", "Receiving Firebase data"); }
  }, error => {
    readFailed = true; render({}); text("databaseMessage", readableError(error));
  });
  const stopEvents = onValue(query(ref(database, EVENTS_PATH), orderByChild("timestamp"), limitToLast(5)), s => {
    const rows = rowsFromSnapshot(s).reverse();
    tableRows($("recentEvents"), rows.map(e => [time(e.timestamp), eventDescription(e)]));
    text("recentMessage", rows.length ? "" : "No recorded events yet.");
  }, error => text("recentMessage", readableError(error)));
  const timer = setInterval(updateStatus, 1000);
  return () => { stopOffset(); stopConnection(); stopLive(); stopEvents(); clearInterval(timer); };
});

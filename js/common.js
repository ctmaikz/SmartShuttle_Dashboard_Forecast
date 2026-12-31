export const $ = id => document.getElementById(id);
export const finite = value => typeof value === "number" && Number.isFinite(value);
export const text = (id, value) => { $(id).textContent = value ?? "—"; };
export const format = (value, unit = "", decimals = 1) => finite(value) ? value.toFixed(decimals) + unit : "Unavailable";
export const bool = (value, yes, no) => value === true ? yes : value === false ? no : "Unavailable";
export const time = timestamp => finite(timestamp) && timestamp > 0 ? new Date(timestamp).toLocaleString("en-MY", { timeZone: "Asia/Kuala_Lumpur", dateStyle: "medium", timeStyle: "medium" }) : "Unknown";
export const shortTime = timestamp => new Date(timestamp).toLocaleTimeString("en-MY", { timeZone: "Asia/Kuala_Lumpur", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false });
export function rowsFromSnapshot(snapshot) {
  const rows = [];
  snapshot.forEach(child => {
    const data = child.val();
    if (data && finite(data.timestamp) && data.timestamp > 0) rows.push({ ...data, key: child.key });
  });
  return rows.sort((a,b) => a.timestamp - b.timestamp);
}
export function readableError(error) {
  return "Firebase read failed (" + (error.code || "unknown error") + "). Check your database URL, user UID and security rules.";
}
export function tableRows(body, rows) {
  body.replaceChildren();
  for (const row of rows) {
    const tr = document.createElement("tr");
    for (const value of row) {
      const td = document.createElement("td");
      td.textContent = value ?? "—";
      tr.appendChild(td);
    }
    body.appendChild(tr);
  }
}
export function downloadCSV(filename, headers, rows) {
  const escape = value => {
    let s = String(value ?? "");
    // Prevent spreadsheet formula injection from string cells.
    if (typeof value === "string" && /^[\s]*[=+\-@]/.test(s)) s = "'" + s;
    return '"' + s.replaceAll('"', '""') + '"';
  };
  const csv = [headers, ...rows].map(row => row.map(escape).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob(["\uFEFF", csv], {type:"text/csv;charset=utf-8"}));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function eventDescription(e) {
  const messages = [];
  if (finite(e.entriesAdded) && e.entriesAdded > 0) messages.push(e.entriesAdded + " passenger(s) entered");
  if (finite(e.exitsAdded) && e.exitsAdded > 0) messages.push(e.exitsAdded + " passenger(s) exited");
  if (e.shuttleChanged === true) messages.push(e.shuttleArrived === true ? "Shuttle arrival detected" : "Arrival detection ended (" + (e.shuttleStatus || "unknown") + ")");
  if (e.rainChanged === true) messages.push(e.isRaining === true ? "Rain detected" : "Sensing plate dry");
  if (e.demandChanged === true) messages.push(e.passengerDemand === true ? "Estimated demand active" : "Estimated demand inactive");
  if (e.capacityChanged === true) messages.push("Capacity indicator: " + (e.ledStatus || "Unknown"));
  return messages.join(" · ") || "Status change";
}
export function eventCategories(e) {
  const list = [];
  if (e.entriesAdded > 0 || e.exitsAdded > 0) list.push("Passenger");
  if (e.shuttleChanged === true) list.push("Shuttle");
  if (e.rainChanged === true) list.push("Weather");
  if (e.demandChanged === true || e.capacityChanged === true) list.push("Shelter");
  return list;
}

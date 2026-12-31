import { database, EVENTS_PATH } from "./firebase-config.js";
import { protectPage } from "./auth.js";
import { ref,onValue,query,orderByChild,limitToLast } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-database.js";
import { $,text,time,rowsFromSnapshot,readableError,eventDescription,eventCategories,tableRows,downloadCSV } from "./common.js";

protectPage(() => {
  let data=[],filtered=[];
  function render() {
    const category=$("categorySelect").value;
    filtered=[...data].reverse().filter(e=>category==="All"||eventCategories(e).includes(category));
    text("eventCount",filtered.length);
    text("eventMessage",filtered.length?"Recent recorded changes, newest first · Malaysia time":"No matching event records yet. Trigger a sensor status change.");
    tableRows($("eventRows"),filtered.map(e=>[time(e.timestamp),eventCategories(e).join(", ") || "Status",eventDescription(e),e.passengerCount]));
    $("exportEvents").disabled=!filtered.length;
  }
  function exportData() {
    downloadCSV("smartshuttle_events.csv",["timestamp_utc","categories","description","passengerCount","entriesAdded","exitsAdded"],filtered.map(e=>[new Date(e.timestamp).toISOString(),eventCategories(e).join("; "),eventDescription(e),e.passengerCount,e.entriesAdded,e.exitsAdded]));
  }
  $("categorySelect").addEventListener("change",render);
  $("exportEvents").addEventListener("click",exportData);
  const stop=onValue(query(ref(database,EVENTS_PATH),orderByChild("timestamp"),limitToLast(250)),s=>{data=rowsFromSnapshot(s);render();},error=>{data=[];render();text("eventMessage",readableError(error));});
  return ()=>{stop();$("categorySelect").removeEventListener("change",render);$("exportEvents").removeEventListener("click",exportData);};
});

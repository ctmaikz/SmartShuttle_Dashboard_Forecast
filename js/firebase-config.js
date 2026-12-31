import { initializeApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import { getDatabase } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-database.js";

// Firebase web configuration.
const firebaseConfig = {
  apiKey: "AIzaSyBGqgdRc6rv4NORzCe7DgXucmS78VQhEls",
  authDomain: "smart-campus-shuttle-shelter.firebaseapp.com",
  databaseURL: "https://smart-campus-shuttle-shelter-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "smart-campus-shuttle-shelter",
  storageBucket: "smart-campus-shuttle-shelter.firebasestorage.app",
  messagingSenderId: "441686134111",
  appId: "1:441686134111:web:f77315b0b54e0321383aea"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const database = getDatabase(app);
const SHELTER_PATH = "shelters/shelter_01";
const LIVE_PATH = SHELTER_PATH + "/live";
const HISTORY_PATH = SHELTER_PATH + "/history";
const EVENTS_PATH = SHELTER_PATH + "/events";
export { app, auth, database, LIVE_PATH, HISTORY_PATH, EVENTS_PATH };

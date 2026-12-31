import { auth } from "./firebase-config.js";
import { onAuthStateChanged, signInWithEmailAndPassword, signOut, setPersistence, browserSessionPersistence } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";

const loginForm = document.getElementById("loginForm");
if (loginForm) {
  onAuthStateChanged(auth, user => {
    if (user) location.replace("dashboard.html");
  });
  loginForm.addEventListener("submit", async event => {
    event.preventDefault();
    const button = document.getElementById("loginButton");
    const message = document.getElementById("loginMessage");
    button.disabled = true;
    button.textContent = "Signing in…";
    message.textContent = "";
    try {
      await setPersistence(auth, browserSessionPersistence);
      await signInWithEmailAndPassword(
        auth, document.getElementById("email").value.trim(),
        document.getElementById("password").value
      );
      location.replace("dashboard.html");
    } catch (error) {
      console.error("Authentication:", error.code);
      message.textContent = "Unable to sign in (" + (error.code || "unknown error") + "). Check credentials and network.";
      button.disabled = false;
      button.textContent = "Sign in";
    }
  });
}

// Each protected page calls this function, receives authenticated data access,
// and supplies a cleanup callback when auth status changes.
export function protectPage(start) {
  let stop = null;
  const content = document.getElementById("pageContent");
  const logout = document.getElementById("logoutButton");
  logout.addEventListener("click", async () => {
    try { await signOut(auth); }
    catch (error) { alert("Sign out failed. Please try again."); }
  });
  onAuthStateChanged(auth, user => {
    if (stop) { stop(); stop = null; }
    content.hidden = true;
    if (!user) {
      location.replace("index.html");
      return;
    }
    document.getElementById("userEmail").textContent = user.email || "Authenticated user";
    content.hidden = false;
    stop = start(user);
  });
}

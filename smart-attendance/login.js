// login.js
import { auth, database } from './firebase.js';
import { signInWithEmailAndPassword } from "https://www.gstatic.com/firebasejs/10.5.0/firebase-auth.js";
import { ref, get } from "https://www.gstatic.com/firebasejs/10.5.0/firebase-database.js";

const loginForm = document.getElementById("loginForm");
const errorMsg = document.getElementById("errorMsg");

// === Show/Hide Password Feature ===
const passwordInput = document.getElementById("password");
const togglePasswordBtn = document.getElementById("togglePassword");

togglePasswordBtn.addEventListener("click", () => {
  const isPasswordHidden = passwordInput.type === "password";
  passwordInput.type = isPasswordHidden ? "text" : "password";
  togglePasswordBtn.textContent = isPasswordHidden ? "Hide" : "Show";
});

// === Login Functionality ===
loginForm.addEventListener("submit", (e) => {
  e.preventDefault();

  const email = document.getElementById("email").value;
  const password = document.getElementById("password").value;

  signInWithEmailAndPassword(auth, email, password)
    .then((userCredential) => {
      const user = userCredential.user;

      // Fetch user role from Realtime Database
      get(ref(database, 'users/' + user.uid))
        .then((snapshot) => {
          if (snapshot.exists()) {
            const role = snapshot.val().role;
            if (role === "student") window.location.href = "student.html";
            else if (role === "lecturer") window.location.href = "lecturer.html";
            else if (role === "admin") window.location.href = "admin.html";
            else errorMsg.textContent = "User role not recognized!";
          } else {
            errorMsg.textContent = "User not found in database!";
          }
        })
        .catch(dbErr => errorMsg.textContent = "Database error: " + dbErr.message);
    })
    .catch(err => errorMsg.textContent = "Login failed: " + err.message);
});

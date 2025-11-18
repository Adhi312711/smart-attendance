// firebase.js
// Import the functions you need from the SDKs you need
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.5.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.5.0/firebase-auth.js";
import { getDatabase } from "https://www.gstatic.com/firebasejs/10.5.0/firebase-database.js";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyAD4dakDpG3OofHTLKOzYSQTcNt8wsSGBU",
  authDomain: "smartclassroomesp32-62415.firebaseapp.com",
  databaseURL: "https://smartclassroomesp32-62415-default-rtdb.firebaseio.com",
  projectId: "smartclassroomesp32-62415",
  storageBucket: "smartclassroomesp32-62415.firebasestorage.app",
  messagingSenderId: "506956637167",
  appId: "1:506956637167:web:5e116c1284b2689a6acc1a"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const database = getDatabase(app);

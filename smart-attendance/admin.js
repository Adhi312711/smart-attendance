import { auth, database } from './firebase.js';
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.5.0/firebase-auth.js";
import { ref, get, set, remove } from "https://www.gstatic.com/firebasejs/10.5.0/firebase-database.js";

// DOM elements
const dashboardTab = document.getElementById("dashboardTab");
const manageUsersTab = document.getElementById("manageUsersTab");
const reportsTab = document.getElementById("reportsTab");
const profileTab = document.getElementById("profileTab");

const dashboardContainer = document.getElementById("dashboardContainer");
const profileContainer = document.getElementById("profileContainer");
const addUserContainer = document.getElementById("addUserContainer");
const usersTableContainer = document.getElementById("usersTableContainer");
const reportsContainer = document.getElementById("reportsContainer");

let currentUserUID = null;
let adminDataCache = null;

// -------------------
// Auth listener
// -------------------
onAuthStateChanged(auth, async (user) => {
  if (!user) {
    window.location.href = "index.html";
    return;
  }

  const userRef = ref(database, `users/${user.uid}`);
  const snap = await get(userRef);

  if (snap.exists() && snap.val().role === "admin") {
    currentUserUID = user.uid;
    adminDataCache = snap.val();
    showSection("profile");
  } else {
    alert("Access denied. Only admins can access this page.");
    await signOut(auth);
    window.location.href = "index.html";
  }
});

// -------------------
// Show Section
// -------------------
function showSection(section) {
  dashboardContainer.style.display = "none";
  profileContainer.style.display = "none";
  addUserContainer.style.display = "none";
  usersTableContainer.style.display = "none";
  reportsContainer.style.display = "none";

  if(section === "dashboard") dashboardContainer.style.display = "block";
  else if(section === "profile") profileContainer.style.display = "block";
  else if(section === "users") {
    addUserContainer.style.display = "block";
    usersTableContainer.style.display = "block";
    loadUsers();
  }
  else if(section === "reports") loadReports();
}

// -------------------
// Tab Click Listeners
// -------------------
dashboardTab.addEventListener("click", () => showSection("dashboard"));
profileTab.addEventListener("click", () => showSection("profile"));
manageUsersTab.addEventListener("click", () => showSection("users"));
reportsTab.addEventListener("click", () => showSection("reports"));

// -------------------
// Load Users
// -------------------
async function loadUsers() {
  const userTableBody = document.getElementById("userTableBody");
  const searchInput = document.getElementById("userSearch");

  try {
    const snapshot = await get(ref(database, "users"));
    if (!snapshot.exists()) {
      userTableBody.innerHTML = `<tr><td colspan="5">No users found.</td></tr>`;
      return;
    }

    const users = Object.entries(snapshot.val()).map(([uid, u]) => ({ ...u, uid }));
    renderUsers(users);

    searchInput.oninput = () => {
      const term = searchInput.value.toLowerCase();
      const filtered = users.filter(u => u.name && u.name.toLowerCase().includes(term));
      renderUsers(filtered);
    };

    function renderUsers(list) {
      userTableBody.innerHTML = "";
      list.forEach(user => {
        const row = document.createElement("tr");
        row.innerHTML = `
          <td style="padding:8px;">${user.name || "—"}</td>
          <td style="padding:8px;">${user.email || "—"}</td>
          <td style="padding:8px;">${user.role || "—"}</td>
          <td style="padding:8px;">${user.cardUID || "—"}</td>
          <td style="padding:8px;">
            <button onclick="deleteUser('${user.uid}')">Remove</button>
          </td>
        `;
        userTableBody.appendChild(row);
      });
    }
  } catch (err) {
    console.error(err);
    userTableBody.innerHTML = `<tr><td colspan="5" style="color:red;">Error loading users.</td></tr>`;
  }
}

// --- Add User ---
const addUserForm = document.getElementById("addUserForm");
addUserForm.onsubmit = async (e) => {
  e.preventDefault();

  const newUser = {
    name: document.getElementById("newName").value.trim(),
    email: document.getElementById("newEmail").value.trim(),
    role: document.getElementById("newRole").value,
    studentNumber: document.getElementById("newStudentNumber").value.trim() || "",
    cardUID: document.getElementById("newCardUID").value.trim() || "",
  };

  const password = document.getElementById("newPassword").value;

  if (!newUser.role) {
    alert("Please select a role.");
    return;
  }

  try {
    // Create user in Firebase Auth
    const { createUserWithEmailAndPassword } = await import("https://www.gstatic.com/firebasejs/10.5.0/firebase-auth.js");
    const userCredential = await createUserWithEmailAndPassword(auth, newUser.email, password);
    const uid = userCredential.user.uid;

    // Save user info to Realtime Database under the generated UID
    const { set } = await import("https://www.gstatic.com/firebasejs/10.5.0/firebase-database.js");
    await set(ref(database, `users/${uid}`), newUser);

    alert(`User "${newUser.name}" added successfully!`);
    addUserForm.reset();

    // Reload users table
    manageUsersTab.click();
  } catch (err) {
    console.error(err);
    alert("Error adding user: " + err.message);
  }
};


// -------------------
// Delete User
// -------------------
window.deleteUser = async function(uid) {
  if(!confirm("Are you sure you want to remove this user?")) return;
  try {
    await remove(ref(database, `users/${uid}`));
    alert("User removed successfully.");
    loadUsers();
  } catch(err) {
    alert("Error removing user: " + err.message);
  }
};

// -------------------
// Load Reports
// -------------------
async function loadReports() {
  dashboardContainer.style.display = "none";
  profileContainer.style.display = "none";
  addUserContainer.style.display = "none";
  usersTableContainer.style.display = "none";
  reportsContainer.style.display = "block";

  try {
    const [usersSnap, attendanceSnap] = await Promise.all([
      get(ref(database, "users")),
      get(ref(database, "attendance")),
    ]);

    const users = usersSnap.val() || {};
    const attendance = attendanceSnap.val() || {};

    const records = [];
    for (const [uid, days] of Object.entries(attendance)) {
      const student = users[uid];
      if (!student || student.role !== "student") continue;
      for (const [date, rec] of Object.entries(days)) {
        records.push({
          uid,
          name: student.name,
          date,
          status: rec.status || "Present",
        });
      }
    }

    if(records.length === 0) {
      reportsContainer.innerHTML = `<p>No attendance data found.</p>`;
      return;
    }

    const summary = {};
    records.forEach(r => {
      if(!summary[r.name]) summary[r.name] = {present:0, absent:0, late:0, total:0};
      summary[r.name].total++;
      if(r.status==="Present") summary[r.name].present++;
      else if(r.status==="Late") summary[r.name].late++;
      else summary[r.name].absent++;
    });

    const avgAttendance = Object.entries(summary).map(([name,s]) => ({
      name,
      percent: ((s.present/s.total)*100).toFixed(1)
    }));

    const top10Low = avgAttendance.sort((a,b)=>a.percent-b.percent).slice(0,10);

    reportsContainer.innerHTML = `
      <h2>📈 System Reports</h2>
      <div class="chart-container"><canvas id="lowAttendanceChart"></canvas></div>
      <div class="chart-container"><canvas id="roleDistributionChart"></canvas></div>
    `;

    new Chart(document.getElementById("lowAttendanceChart"), {
      type:"bar",
      data:{
        labels: top10Low.map(s=>s.name),
        datasets:[{label:"Attendance %", data: top10Low.map(s=>s.percent), backgroundColor:"rgba(255,99,132,0.7)"}]
      },
      options:{indexAxis:"y", responsive:true}
    });

    const roleCounts = Object.values(users).reduce((acc,u)=>{
      acc[u.role] = (acc[u.role]||0)+1;
      return acc;
    },{});

    new Chart(document.getElementById("roleDistributionChart"), {
      type:"pie",
      data:{
        labels:Object.keys(roleCounts),
        datasets:[{data:Object.values(roleCounts), backgroundColor:["#4caf50","#2196f3","#ff9800","#9c27b0"]}]
      },
      options:{responsive:true}
    });

  } catch(err) {
    console.error(err);
    reportsContainer.innerHTML = `<p style="color:red;">Error loading reports.</p>`;
  }
}

// -------------------
// Logout
// -------------------
function logout() {
  signOut(auth)
    .then(() => window.location.href="index.html")
    .catch(err=>alert("Logout error: "+err));
}
window.logout = logout;

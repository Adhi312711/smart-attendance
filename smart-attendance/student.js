import { auth, database } from './firebase.js';
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.5.0/firebase-auth.js";
import { ref, get } from "https://www.gstatic.com/firebasejs/10.5.0/firebase-database.js";

const container = document.getElementById("studentContainer");
const dashboardTab = document.getElementById("dashboardTab");
const attendanceTab = document.getElementById("attendanceTab");
const profileTab = document.getElementById("profileTab");

let currentUser = null;
let studentData = null;

// -------------------
// Auth listener
// -------------------
onAuthStateChanged(auth, (user) => {
  if (user) {
    currentUser = user;
    console.log("Logged in as:", user.email);
    loadDashboard(); // default = show profile info
  } else {
    window.location.href = "index.html";
  }
});

// -------------------
// Load student dashboard (Profile)
// -------------------
function loadDashboard() {
  const studentRef = ref(database, `users/${currentUser.uid}`);
  get(studentRef)
    .then((snapshot) => {
      if (snapshot.exists()) {
        studentData = snapshot.val();
        if (studentData.role === "student") {
          container.innerHTML = `
            <h2>Welcome, ${studentData.name || currentUser.email}!</h2>
            <p><strong>Student Number:</strong> ${studentData.studentNumber || 'N/A'}</p>
            <p><strong>Email:</strong> ${studentData.email}</p>
            <p><strong>Card UID:</strong> ${studentData.cardUID || 'N/A'}</p>
          `;
        } else {
          container.innerHTML = `<p>You are not authorized to view this page.</p>`;
        }
      } else {
        container.innerHTML = `<p>No user data found.</p>`;
      }
    })
    .catch((error) => {
      console.error("Error fetching student data:", error);
      container.innerHTML = `<p style="color:red;">Error loading student data.</p>`;
    });
}

// -------------------
// Reports tab (Charts)
// -------------------
dashboardTab.addEventListener("click", async () => {
  container.innerHTML = `<h2>Loading your reports...</h2>`;
  try {
    const attendanceRef = ref(database, `attendance/${currentUser.uid}`);
    const snapshot = await get(attendanceRef);

    if (!snapshot.exists()) {
      container.innerHTML = `<p>No attendance data available to generate reports.</p>`;
      return;
    }

    const records = snapshot.val();
    const dates = [];
    const statuses = [];
    let presentCount = 0, absentCount = 0;

    Object.entries(records)
      .sort(([a], [b]) => a.localeCompare(b))
      .forEach(([date, record]) => {
        dates.push(date);
        statuses.push(record.status === "Present" ? 1 : 0);
        if (record.status === "Present") presentCount++;
        else absentCount++;
      });

    const attendancePercent = ((presentCount / (presentCount + absentCount)) * 100).toFixed(1);

    // Insert charts with spacing and titles
    container.innerHTML = `
      <h2>Attendance Insights</h2>
      <p><strong>Overall Attendance:</strong> ${attendancePercent}%</p>

      <h3>Attendance Trend</h3>
      <canvas id="trendChart" height="120" style="margin-bottom:30px;"></canvas>

      <h3>Attendance Summary</h3>
      <canvas id="summaryChart" height="120"></canvas>
    `;

    // ---- Attendance trend (Line chart)
    new Chart(document.getElementById("trendChart"), {
      type: "line",
      data: {
        labels: dates,
        datasets: [{
          label: "Attendance Trend (1 = Present, 0 = Absent)",
          data: statuses,
          borderColor: "rgba(75, 192, 192, 1)",
          backgroundColor: "rgba(75, 192, 192, 0.2)",
          tension: 0.3,
          fill: true
        }]
      },
      options: {
        responsive: true,
        scales: {
          y: { beginAtZero: true, max: 1, ticks: { stepSize: 1 } }
        }
      }
    });

    // ---- Summary (Pie chart)
    new Chart(document.getElementById("summaryChart"), {
      type: "doughnut",
      data: {
        labels: ["Present", "Absent"],
        datasets: [{
          data: [presentCount, absentCount],
          backgroundColor: ["#4CAF50", "#F44336"]
        }]
      },
      options: {
        responsive: true,
        plugins: { legend: { position: "bottom" } }
      }
    });

  } catch (error) {
    console.error("Error loading reports:", error);
    container.innerHTML = `<p style="color:red;">Error loading charts.</p>`;
  }
});

// -------------------
// Attendance tab
// -------------------
attendanceTab.addEventListener("click", () => {
  container.innerHTML = `<h2>Loading your attendance...</h2>`;

  get(ref(database, `attendance/${currentUser.uid}`))
    .then((snapshot) => {
      const records = snapshot.val();
      if (!records) {
        container.innerHTML = `<p>No attendance records found.</p>`;
        return;
      }

      let table = `
  <h2>Your Attendance</h2>
  <table class="attendance-table" style="width:100%; border-collapse: collapse; margin-top:20px;">
    <thead>
      <tr>
        <th style="padding: 12px 20px; text-align: left;">Date</th>
        <th style="padding: 12px 20px; text-align: left;">Status</th>
      </tr>
    </thead>
    <tbody>
`;

Object.entries(records)
  .sort(([a], [b]) => a.localeCompare(b))
  .forEach(([date, record]) => {
    table += `
      <tr>
        <td style="padding: 12px 20px;">${date}</td>
        <td style="padding: 12px 20px;">${record.status}</td>
      </tr>
    `;
  });

table += `</tbody></table>`;
container.innerHTML = table;

    })
    .catch((error) => {
      console.error("Error loading attendance:", error);
      container.innerHTML = `<p style="color:red;">Failed to load your attendance.</p>`;
    });
});

// -------------------
// Profile tab (reload dashboard info)
// -------------------
profileTab.addEventListener("click", loadDashboard);

// -------------------
// Logout
// -------------------
function logout() {
  signOut(auth)
    .then(() => window.location.href = "index.html")
    .catch((error) => {
      console.error("Logout error:", error);
      alert("Error logging out. Please try again.");
    });
}
window.logout = logout;

// lecturer.js
import { auth, database } from './firebase.js';
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.5.0/firebase-auth.js";
import { ref, get, onChildAdded, onChildChanged, update, onValue } from "https://www.gstatic.com/firebasejs/10.5.0/firebase-database.js";

// DOM elements
const container = document.getElementById("lecturerContainer");
const dashboardTab = document.getElementById("dashboardTab");
const attendanceTab = document.getElementById("attendanceTab");
const reportsTab = document.getElementById("reportsTab");
const profileTab = document.getElementById("profileTab");

let currentUserUID = null;
let lecturerDataCache = null;

// -------------------
// Auth listener
// -------------------
onAuthStateChanged(auth, (user) => {
    if (user) {
        currentUserUID = user.uid;
        loadDashboard(user.uid);
    } else {
        window.location.href = "index.html";
    }
});

// -------------------
// Load lecturer dashboard
// -------------------
function loadDashboard(uid) {
    const lecturerRef = ref(database, `users/${uid}`);
    get(lecturerRef)
        .then(snapshot => {
            if (snapshot.exists()) {
                lecturerDataCache = snapshot.val();
                showLecturerProfile(lecturerDataCache);
            } else {
                container.innerHTML = `<p>No lecturer data found.</p>`;
            }
        })
        .catch(err => {
            console.error(err);
            container.innerHTML = `<p style="color:red;">Error loading lecturer data.</p>`;
        });
}

// -------------------
// Show lecturer profile
// -------------------
function showLecturerProfile(data) {
    container.innerHTML = `
        <h2>Welcome, ${data.name || "Lecturer"}!</h2>
        <p><strong>Email:</strong> ${data.email}</p>
        <p><strong>Role:</strong> ${data.role}</p>
        <p><strong>Staff Number:</strong> ${data.staffNumber}</p>
        <p><strong>Card Number:</strong> ${data.cardUID}</p>
    `;
}

// -------------------
// Dashboard Tab
// -------------------

dashboardTab.addEventListener("click", () => {
    container.innerHTML = `
        <section class="dashboard-section">
            <h2>All Students</h2>
            <input type="text" id="studentSearch" placeholder="Search by name..." class="search-input" />
            <table class="student-table">
                <thead>
                    <tr><th>Name</th><th>Email</th><th>Card UID</th></tr>
                </thead>
                <tbody id="studentTableBody"></tbody>
            </table>
            <div id="studentAttendanceDetails" class="student-details"></div>
        </section>
    `;

    const searchInput = document.getElementById("studentSearch");
    const studentTableBody = document.getElementById("studentTableBody");
    const studentDetails = document.getElementById("studentAttendanceDetails");

    get(ref(database, "users"))
        .then(snapshot => {
            if (!snapshot.exists()) {
                studentTableBody.innerHTML = `<tr><td colspan="3">No students found.</td></tr>`;
                return;
            }

            const users = snapshot.val();
            const students = Object.entries(users)
                .filter(([uid, u]) => u.role === "student")
                .map(([uid, u]) => ({ ...u, uid }))
                .sort((a, b) => a.name.localeCompare(b.name));

            renderStudentTable(students);

            searchInput.addEventListener("input", () => {
                const term = searchInput.value.toLowerCase();
                renderStudentTable(students.filter(s => s.name.toLowerCase().includes(term)));
            });
        })
        .catch(err => {
            console.error(err);
            studentTableBody.innerHTML = `<tr><td colspan="3" style="color:red;">Error loading students</td></tr>`;
        });

    function renderStudentTable(list) {
        studentTableBody.innerHTML = "";
        list.forEach(student => {
            const row = document.createElement("tr");
            row.innerHTML = `
                <td class="clickable" data-uid="${student.uid}">${student.name}</td>
                <td>${student.email || "—"}</td>
                <td>${student.cardUID || "—"}</td>
            `;
            studentTableBody.appendChild(row);
        });

        document.querySelectorAll(".clickable").forEach(cell => {
            cell.addEventListener("click", () => {
                showStudentAttendance(cell.dataset.uid, cell.textContent);
            });
        });
    }

    function showStudentAttendance(uid, name) {
        studentDetails.innerHTML = `<h3>Attendance Record for ${name}</h3><p>Loading...</p>`;

        const attendanceRef = ref(database, `attendance/${uid}`);
        const today = new Date().toISOString().split("T")[0];
        const liveRef = ref(database, `markAttendance/${today}/${uid}`);

        // Listen to official attendance
        onValue(attendanceRef, snapshot => {
            const recordsData = snapshot.exists() ? snapshot.val() : {};

            // Listen to today's live scan
            onValue(liveRef, liveSnap => {
                const liveData = liveSnap.exists() ? liveSnap.val() : null;

                // Merge liveData into recordsData
                if (liveData) {
                    recordsData[today] = {
                        status: liveData.status || "Present",
                        in: liveData.in || 0,
                        out: liveData.out || 0
                    };
                }

                const records = Object.entries(recordsData).map(([date, record]) => ({
                    date,
                    status: record.status || "Present",
                    time: record.in ? new Date(record.in).toLocaleTimeString() : "—"
                }));

                records.sort((a, b) => new Date(b.date) - new Date(a.date));

                studentDetails.innerHTML = `
                    <table class="attendance-history">
                        <thead>
                            <tr><th>Date</th><th>Status</th><th>Time</th></tr>
                        </thead>
                        <tbody>
                            ${records.map(r => `
                                <tr>
                                    <td>${r.date}</td>
                                    <td>${r.status}</td>
                                    <td>${r.time}</td>
                                </tr>
                            `).join("")}
                        </tbody>
                    </table>
                `;
            });
        }, error => {
            console.error("Error reading attendance:", error);
        });
    }
});

// -------------------
// Profile Tab
// -------------------
profileTab.addEventListener("click", () => {
    lecturerDataCache ? showLecturerProfile(lecturerDataCache) : loadDashboard(currentUserUID);
});



// Mark Attendance 
// Mark Attendance 
attendanceTab.addEventListener("click", async () => {
    container.innerHTML = `
        <section class="attendance-section">
            <h2>Mark Attendance</h2>
            <div id="live-status" class="status">● Live</div>
            <p>Students in class today: <span id="studentsLoggedIn">0</span></p>
            <table id="attendanceTable" class="attendance-table" style="border-collapse: separate; border-spacing: 0 8px; width: 100%;">
                <thead>
                    <tr>
                        <th style="padding: 8px 12px;">Student</th>
                        <th style="padding: 8px 12px;">Status</th>
                        <th style="padding: 8px 12px;">Time</th>
                    </tr>
                </thead>
                <tbody></tbody>
            </table>
        </section>
    `;

    const attendanceTable = document.querySelector("#attendanceTable tbody");
    const liveStatus = document.getElementById("live-status");
    const studentsLoggedIn = document.getElementById("studentsLoggedIn");
    let loggedInCount = 0;

    function setLiveStatus(status) {
        liveStatus.textContent = status === "online" ? "● Live" : "⚠️ Offline";
        liveStatus.style.color = status === "online" ? "limegreen" : "red";
    }

    window.addEventListener("online", () => setLiveStatus("online"));
    window.addEventListener("offline", () => setLiveStatus("offline"));
    setLiveStatus(navigator.onLine ? "online" : "offline");

    const today = new Date().toISOString().split("T")[0];

    // Fetch all users to map UID to name
    const usersSnap = await get(ref(database, "users"));
    const users = usersSnap.val() || {};

    // Listen directly on today’s attendance in markAttendance node
    const markAttendanceRef = ref(database, `markAttendance/${today}`);

    onChildAdded(markAttendanceRef, snapshot => {
        const record = snapshot.val();
        addOrUpdateRow(snapshot.key, record);  // snapshot.key is UID
    });

    onChildChanged(markAttendanceRef, snapshot => {
        const record = snapshot.val();
        addOrUpdateRow(snapshot.key, record);
    });

    // Helper: sync live record to official attendance node
    function syncToAttendanceNode(uid, record) {
        const studentAttendanceRef = ref(database, `attendance/${uid}/${today}`);
        const attendanceData = {
            status: record.status || "Present",
            in: record.in || 0,
            out: record.out || 0,
            cardUID: record.cardUID || ""
        };
        update(studentAttendanceRef, attendanceData)
            .then(() => console.log(`Attendance for ${uid} synced.`))
            .catch(err => console.error("Error syncing attendance:", err));
    }

    function addOrUpdateRow(uid, record) {
        const rowId = `row-${uid}`;
        let row = document.getElementById(rowId);
        const name = uid.startsWith("guest_") ? uid : (users[uid]?.name || uid);

        const status = record.out && record.out > 0 ? "Logged Out" : (record.status || "Present");
        const time = record.out && record.out > 0
            ? new Date(record.out).toLocaleTimeString()
            : record.in ? new Date(record.in).toLocaleTimeString() : "—";

        if (!row) {
            loggedInCount++;
            studentsLoggedIn.textContent = loggedInCount;

            row = document.createElement("tr");
            row.id = rowId;
            row.innerHTML = `
                <td style="padding: 6px 12px;">${name}</td>
                <td style="padding: 6px 12px;">${status}</td>
                <td style="padding: 6px 12px;">${time}</td>
            `;
            attendanceTable.prepend(row);
        } else {
            row.children[1].textContent = status;
            row.children[2].textContent = time;

            if (record.out && record.out > 0) {
                loggedInCount = Math.max(0, loggedInCount - 1);
                studentsLoggedIn.textContent = loggedInCount;
            }
        }

        // ✅ Sync this record to the official attendance node
        syncToAttendanceNode(uid, record);
    }
});


// -------------------
// Reports Tab
// -------------------
reportsTab.addEventListener("click", async () => {
    container.innerHTML = `<h2>Loading Reports...</h2>`;

    try {
        const [usersSnap, attSnap] = await Promise.all([
            get(ref(database, "users")),
            get(ref(database, "attendance"))
        ]);

        const users = usersSnap.val() || {};
        const attendance = attSnap.val() || {};

        // ---- Filter students ----
        const students = Object.entries(users)
            .filter(([uid, u]) => u.role === "student")
            .map(([uid, u]) => ({ ...u, uid }));

        // ---- Build attendance records ----
        const records = [];
        for (const [uid, days] of Object.entries(attendance)) {
            const student = users[uid];
            if (!student || student.role !== "student") continue;
            for (const [date, rec] of Object.entries(days)) {
                records.push({
                    uid,
                    name: student.name,
                    date,
                    status: rec.status
                });
            }
        }

        if (records.length === 0) {
            container.innerHTML = `<p>No attendance data found.</p>`;
            return;
        }

        // ---- Convert statuses ----
        const statusMap = { Present: 1, Late: 0.5, Absent: 0 };

        // ---- Attendance summary per student ----
        const summaryMap = {};
        records.forEach(r => {
            const uid = r.uid;
            if (!summaryMap[uid]) {
                summaryMap[uid] = { name: r.name, total: 0, present: 0, late: 0, absent: 0 };
            }
            summaryMap[uid].total++;
            if (r.status === "Present") summaryMap[uid].present++;
            else if (r.status === "Late") summaryMap[uid].late++;
            else summaryMap[uid].absent++;
        });

        const summary = Object.values(summaryMap).map(s => {
            const attendancePct = (s.present / s.total) * 100;
            const riskScore = (s.absent + 0.5 * s.late) / s.total;
            let riskLevel = "Low";
            if (riskScore > 0.3) riskLevel = "High";
            else if (riskScore > 0.15) riskLevel = "Moderate";
            return { ...s, attendancePct, riskScore, riskLevel };
        });

        // ---- Prepare daily average attendance ----
        const dailyData = {};
        records.forEach(r => {
            if (!dailyData[r.date]) dailyData[r.date] = [];
            dailyData[r.date].push(statusMap[r.status] || 0);
        });
        const dailyLabels = Object.keys(dailyData).sort();
        const dailyAvg = dailyLabels.map(d =>
            dailyData[d].reduce((a, b) => a + b, 0) / dailyData[d].length
        );

        // ---- Predicted absence (simple heuristic instead of ML) ----
        const predicted = summary
            .map(s => ({
                name: s.name,
                predictedAbsentProb: (s.riskScore * 100).toFixed(2),
                riskLevel: s.riskLevel
            }))
            .sort((a, b) => b.predictedAbsentProb - a.predictedAbsentProb)
            .slice(0, 10);

        // ---- UI and charts ----
        container.innerHTML = `
            <h2>📊 Attendance Analytics Dashboard</h2>
            <div class="chart-container"><canvas id="dailyChart"></canvas></div>
            <div class="chart-container"><canvas id="lowAttendanceChart"></canvas></div>
            <div class="chart-container"><canvas id="riskChart"></canvas></div>
            <div class="chart-container"><canvas id="predictedChart"></canvas></div>
        `;

        // --- Chart 1: Daily average attendance (line) ---
        new Chart(document.getElementById("dailyChart"), {
            type: "line",
            data: {
                labels: dailyLabels,
                datasets: [{
                    label: "Avg Attendance",
                    data: dailyAvg,
                    borderColor: "#007bff",
                    fill: false,
                    tension: 0.2
                }]
            },
            options: { responsive: true }
        });

        // --- Chart 2: Top 10 lowest attendance (bar) ---
        const lowTop10 = summary.sort((a, b) => a.attendancePct - b.attendancePct).slice(0, 10);
        new Chart(document.getElementById("lowAttendanceChart"), {
            type: "bar",
            data: {
                labels: lowTop10.map(s => s.name),
                datasets: [{
                    label: "Attendance %",
                    data: lowTop10.map(s => s.attendancePct),
                    backgroundColor: "rgba(255, 99, 132, 0.7)"
                }]
            },
            options: { indexAxis: "y", responsive: true }
        });

        // --- Chart 3: Risk level counts (bar) ---
        const riskCounts = summary.reduce((acc, s) => {
            acc[s.riskLevel] = (acc[s.riskLevel] || 0) + 1;
            return acc;
        }, {});
        new Chart(document.getElementById("riskChart"), {
            type: "bar",
            data: {
                labels: Object.keys(riskCounts),
                datasets: [{
                    label: "Number of Students",
                    data: Object.values(riskCounts),
                    backgroundColor: ["#4caf50", "#ff9800", "#f44336"]
                }]
            },
            options: { responsive: true }
        });

        // --- Chart 4: Predicted likely absentees (bar) ---
        new Chart(document.getElementById("predictedChart"), {
            type: "bar",
            data: {
                labels: predicted.map(p => p.name),
                datasets: [{
                    label: "Predicted Absence Probability (%)",
                    data: predicted.map(p => p.predictedAbsentProb),
                    backgroundColor: "#9c27b0"
                }]
            },
            options: { indexAxis: "y", responsive: true }
        });

    } catch (error) {
        console.error("Error loading reports:", error);
        container.innerHTML = `<p style="color:red;">Failed to load reports. Please try again.</p>`;
    }
});


// -------------------
// Logout
// -------------------
function logout() {
    signOut(auth)
        .then(() => window.location.href = "index.html")
        .catch(err => alert("Logout error: " + err));
}
window.logout = logout;
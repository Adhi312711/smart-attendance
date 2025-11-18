# Smart Attendance System (PWA + Firebase)

This project is a **Smart Attendance Web Application** built using modern web technologies to provide a fast, secure, and reliable attendance‑tracking solution suitable for institutions, classrooms, workplaces, or events.

---

## 🚀 **Project Overview**

The Smart Attendance System is designed as a **Progressive Web App (PWA)** for cross‑platform accessibility. It includes real‑time data syncing, secure authentication, and offline support using Firebase services.

---

## 🛠️ **Technologies Used**

* **Firebase Authentication** – Secure login system.
* **Firebase Firestore** – Real‑time database for attendance logs and user data.
* **Firebase Hosting** – Fast, scalable hosting for the web app.
* **Firebase Cloud Messaging (Optional)** – Push notifications.
* **Progressive Web App (PWA)** – Offline support, app‑like interface, installable.
* **HTML / CSS / JavaScript** – Frontend logic and UI.
* **Service Workers** – Caching and offline functionality.

---

## 📌 **Key Features**

* **User Authentication:** Students/Employees log in securely using Firebase Auth.
* **Real‑Time Attendance Updates:** Attendance is captured and synced instantly via Firestore.
* **QR Code / Manual Attendance:** Supports scanning or button‑based check‑in (if applicable).
* **Offline Mode:** App still works without internet and syncs automatically later.
* **Installable PWA:** Can be added to mobile home screens for fast access.
* **Dashboard & Logs:** Admins can monitor attendance records, timestamps, and user activity.

---

## 📂 **Project Structure**

```
/ (root)
├── index.html
├── app.js
├── firebase.js
├── manifest.json
├── service-worker.js
└── /assets
```

---

## ⚙️ **How It Works**

1. User logs in using Firebase Authentication.
2. System loads real‑time attendance data from Firestore.
3. User checks in/out — data is saved instantly.
4. Service Worker caches UI files for offline use.
5. When connection is restored, offline data is synced.

---

## 🔌 **Hardware Integration (ESP32 + RFID)**

This Smart Attendance platform works together with an **ESP32-based RFID reader system** installed at classroom entrances. The process:

* Students tap their **RFID student card** on the ESP32 scanner.
* The ESP32 validates the card against Firebase.
* If the student is valid, it automatically logs their attendance in real time.
* Lecturers can immediately see **live attendance updates** on the dashboard.
* Each scan is timestamped and synced instantly to Firestore, ensuring accurate, tamper‑proof attendance records.

This seamless integration allows for hands-free, hardware-assisted attendance with the convenience of a modern PWA frontend.

---

## 🧪 **Future Improvements**

* Automated attendance using geofencing or Bluetooth.
* Admin analytics dashboard.
* Export attendance reports (PDF / CSV).
* Role‑based access control.

---

## 👨‍💻 **Developed By**

**Adithiya Premraj Maharaj**
IoT Architecture & Engineering Enthusiast


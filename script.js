
// =====================================
// MASTI KI PATHSHALA
// Demo version - data saved in browser
// =====================================
const SUPABASE_URL = "https://npgptuolzwoftvzrzpeq.supabase.co";

const SUPABASE_KEY = "sb_publishable_KgHVbRQ6RTKh74B4Leo8Aw_5kJbxHQG";


const supabaseclient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

console.log("Supabase connected:", !!supabaseclient);

async function testDatabase() {
    const { data, error } = await supabaseclient
        .from("clubs")
        .select("*");

    if (error) {
        console.log("Database Error:", error.message);
    } else {
        console.log("Database Connected!");
        console.log("Clubs:", data);
    }
}

testDatabase();

const STORAGE_KEY = "mastiKiPathshalaData";

const CLUBS = [
    "Dance Club", "Drama Club", "Cricket Club", "Mafia Club",
    "UNO Club", "Music Club", "Chess Club", "Splendor Club",
    "Mehndi Club", "Editing Club", "Caram Club", "Cards Club",
    "Study Club", "Badminton Club", "Art & Craft Club",
    "Sketching Club"
];

const initialData = {
    students: [
        {
            id: "DEMO001",
            name: "Pratima Mahant",
            club: "Dance Club",
            house: "Bageshree House"
        }
    ],
    attendance: [],
    leaves: [],
    profileRequests: [],
    clubChanges: [],
    corrections: []
};

let data;

try {
    data = JSON.parse(localStorage.getItem(STORAGE_KEY)) || initialData;
} catch {
    data = initialData;
}

let currentRole = "Admin";
let currentStudentId = "DEMO001";

function saveData() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

function today() {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}

function getStudent(id) {
    return data.students.find(student => student.id === id);
}

function isAdmin() {
    return currentRole === "Admin" ||
           currentRole === "Recreation Coordinator";
}

function visibleStudents() {
    if (isAdmin()) return data.students;

    if (currentRole === "Club Leader") {
        return data.students.filter(s => s.club === "Dance Club");
    }

    return data.students.filter(s => s.id === currentStudentId);
}

function showPage(pageId) {
    document.querySelectorAll(".page").forEach(page => {
        page.classList.add("hidden");
    });

    const selectedPage = document.getElementById(pageId);

    if (selectedPage) {
        selectedPage.classList.remove("hidden");
    }

    const titles = {
        dashboard: "Dashboard",
        students: "Students",
        clubs: "Clubs",
        attendance: "Attendance",
        leaves: "Leave Management",
        "club-requests": "Club Change Requests",
        "profile-requests": "Profile Correction Requests",
        reports: "Reports",
        settings: "Settings"
    };

    document.getElementById("pageTitle").textContent =
        titles[pageId] || "Dashboard";

    renderAll();
}

function openPortal() {
    document.getElementById("homePage").classList.add("hidden");
    document.getElementById("appPage").classList.remove("hidden");
    showPage("dashboard");
}

function goHome() {
    document.getElementById("appPage").classList.add("hidden");
    document.getElementById("homePage").classList.remove("hidden");
}

// =====================================
// DASHBOARD
// =====================================

function renderDashboard() {
    const students = visibleStudents();

    const todayRecords = data.attendance.filter(
        record => record.date === today()
    );

    document.getElementById("dashboardSummary").innerHTML = `
        <div class="summary-grid">
            <div class="welcome-card">
                <h3>${students.length}</h3>
                <p>Students visible to you</p>
            </div>
            <div class="welcome-card">
                <h3>${CLUBS.length}</h3>
                <p>Campus Clubs</p>
            </div>
            <div class="welcome-card">
                <h3>${todayRecords.length}</h3>
                <p>Attendance entries today</p>
            </div>
            <div class="welcome-card">
                <h3>${data.leaves.filter(l => l.status === "Pending").length}</h3>
                <p>Pending Leave Requests</p>
            </div>
        </div>
    `;
}

// =====================================
// STUDENT MANAGEMENT
// =====================================

async function renderStudents() {
    const container = document.getElementById("studentFormContainer");
    const list = document.getElementById("studentList");

    const { data: clubs, error: clubError } = await supabaseclient
        .from("clubs")
        .select("id, name")
        .order("id");

    if (clubError) {
        container.innerHTML = "Error loading clubs: " + escapeHTML(clubError.message);
        return;
    }

    const { data: students, error } = await supabaseclient
        .from("students")
        .select("student_id, full_name, house, club_id, clubs(name)")
        .order("full_name");

    if (error) {
        list.innerHTML = "Error loading students: " + escapeHTML(error.message);
        return;
    }

    data.students = students.map(s => ({
        id: s.student_id,
        name: s.full_name,
        house: s.house || "",
        club: s.clubs?.name || ""
    }));

    if (isAdmin()) {
        container.innerHTML = `
            <h3>Add Student</h3>
            <form id="studentForm">
                <input id="studentId" placeholder="Student ID" required>
                <input id="studentName" placeholder="Student Name" required>

                <select id="studentClub" required>
                    ${clubs.map(c => `
                        <option value="${c.id}">${escapeHTML(c.name)}</option>
                    `).join("")}
                </select>

                <input id="studentHouse" placeholder="House Name">
                <button type="submit">Add Student</button>
            </form>
        `;

        document.getElementById("studentForm").addEventListener("submit", async e => {
            e.preventDefault();

            const student = {
                student_id: document.getElementById("studentId").value.trim(),
                full_name: document.getElementById("studentName").value.trim(),
                club_id: Number(document.getElementById("studentClub").value),
                house: document.getElementById("studentHouse").value.trim()
            };

            const { error } = await supabaseclient
                .from("students")
                .insert([student]);

            if (error) {
                alert("Error: " + error.message);
                return;
            }

            alert("Student added successfully!");
            await renderStudents();
            renderDashboard();
            renderClubs();
        });
    } else {
        container.innerHTML = "<p>Only Admin and Recreation Coordinator can add students.</p>";
    }

    list.innerHTML = `
        <h3>Student List (${students.length})</h3>

        <input id="studentSearch" placeholder="Search student by name or ID">

        <div class="table-wrapper">
            <table>
                <tr>
                    <th>ID</th>
                    <th>Name</th>
                    <th>Club</th>
                    <th>House</th>
                    ${isAdmin() ? "<th>Actions</th>" : ""}
                </tr>

                ${visibleStudents().map(s => `
                    <tr>
                        <td>${escapeHTML(s.id)}</td>
                        <td>${escapeHTML(s.name)}</td>
                        <td>${escapeHTML(s.club)}</td>
                        <td>${escapeHTML(s.house)}</td>
                        ${isAdmin() ? `
                            <td>
                                <button data-edit="${escapeHTML(s.id)}">Edit</button>
                                <button data-delete="${escapeHTML(s.id)}">Delete</button>
                            </td>
                        ` : ""}
                    </tr>
                `).join("")}
            </table>
        </div>
    `;

    document.getElementById("studentSearch").addEventListener("input", e => {
        const query = e.target.value.toLowerCase();

        list.querySelectorAll("table tr:not(:first-child)").forEach(row => {
            row.style.display = row.textContent.toLowerCase().includes(query)
                ? ""
                : "none";
        });
    });

    if (isAdmin()) {
        list.querySelectorAll("[data-edit]").forEach(button => {
            button.addEventListener("click", async () => {
                const id = button.dataset.edit;
                const student = students.find(s => s.student_id === id);

                const name = prompt("Enter student name:", student.full_name);
                if (name === null) return;

                const house = prompt("Enter house:", student.house || "");
                if (house === null) return;

                const clubChoice = prompt(
                    "Enter club number:\n" +
                    clubs.map((c, i) => `${i + 1}. ${c.name}`).join("\n"),
                    String(clubs.findIndex(c => c.id === student.club_id) + 1)
                );

                if (clubChoice === null) return;

                const club = clubs[Number(clubChoice) - 1];

                if (!club) {
                    alert("Invalid club number.");
                    return;
                }

                const { error } = await supabaseclient
                    .from("students")
                    .update({
                        full_name: name.trim(),
                        house: house.trim(),
                        club_id: club.id
                    })
                    .eq("student_id", id);

                if (error) {
                    alert(error.message);
                    return;
                }

                alert("Student updated!");
                await renderStudents();
                renderClubs();
            });
        });

        list.querySelectorAll("[data-delete]").forEach(button => {
            button.addEventListener("click", async () => {
                const id = button.dataset.delete;

                if (!confirm("Are you sure you want to delete this student?")) return;

                const { error } = await supabaseclient
                    .from("students")
                    .delete()
                    .eq("student_id", id);

                if (error) {
                    alert(error.message);
                    return;
                }

                alert("Student deleted!");
                await renderStudents();
                renderDashboard();
                renderClubs();
            });
        });
    }
}


// =====================================
// CLUBS
// =====================================

function renderClubs() {
    document.getElementById("clubList").innerHTML = `
        <div class="club-grid">
            ${CLUBS.map(club => {
                const count = data.students.filter(s => s.club === club).length;

                return `
                    <div class="welcome-card">
                        <h3>${escapeHTML(club)}</h3>
                        <p>${count} students</p>
                    </div>
                `;
            }).join("")}
        </div>
        <p>Club leader details can be added after the leader records are provided.</p>
    `;
}


// =====================================
// ATTENDANCE - SUPABASE
// =====================================
function attendanceWindowOpen() {
    const now = new Date();
    const minutes = now.getHours() * 60 + now.getMinutes();

    return minutes >= 17 * 60 && minutes < 18 * 60;
}
async function renderAttendance() {
    const status = document.getElementById("attendanceStatus");
    const formContainer = document.getElementById("attendanceFormContainer");
    const recordsContainer = document.getElementById("attendanceRecords");

    status.innerHTML = `
        <div class="welcome-card">
            <h3>${attendanceWindowOpen() ? "Attendance is OPEN" : "Attendance is CLOSED"}</h3>
            <p>Daily window: 5:00 PM – 6:00 PM IST</p>
        </div>
    `;

    const { data: students, error: studentError } = await supabaseclient
        .from("students")
        .select("student_id, full_name, club_id, clubs(name)")
        .order("full_name");

    if (studentError) {
        formContainer.innerHTML = "Error: " + escapeHTML(studentError.message);
        return;
    }

    data.students = students.map(s => ({
        id: s.student_id,
        name: s.full_name,
        club: s.clubs?.name || "",
        clubId: s.club_id
    }));

    const studentOptions = data.students.map(s => `
        <option value="${escapeHTML(s.id)}">
            ${escapeHTML(s.name)} (${escapeHTML(s.id)})
        </option>
    `).join("");

    formContainer.innerHTML = `
        <h3>Mark Attendance</h3>
        <form id="attendanceForm">
            <label>Student ID</label>
            <input id="attendanceStudent" list="studentOptions"
                placeholder="Enter Student ID" required>
            <datalist id="studentOptions">
                ${data.students.map(s => `
                    <option value="${escapeHTML(s.id)}">
                        ${escapeHTML(s.name)}
                    </option>
                `).join("")}
            </datalist>
            <button type="submit" ${attendanceWindowOpen() ? "" : "disabled"}>
                Mark Present
            </button>
        </form>
    `;

    document.getElementById("attendanceForm").addEventListener("submit", async e => {
        e.preventDefault();

        if (!attendanceWindowOpen()) {
            alert("Attendance is closed.");
            return;
        }

        const id = document.getElementById("attendanceStudent").value.trim();
        const student = data.students.find(s => s.id === id);

        if (!student) {
            alert("Student not found. Check Student ID.");
            return;
        }

        if (currentRole === "Student" && id !== currentStudentId) {
            alert("You can only mark your own attendance.");
            return;
        }

        if (currentRole === "Club Leader" && student.club !== "Dance Club") {
            alert("You can only mark attendance for your own club.");
            return;
        }

        const { error } = await supabaseclient
            .from("attendance")
            .insert([{
                student_id: student.id,
                club_id: student.clubId,
                attendance_date: today(),
                status: "Present"
            }]);

        if (error) {
            if (error.code === "23505") {
                alert("Attendance is already marked today.");
            } else {
                alert("Attendance error: " + error.message);
            }
            return;
        }

        alert("Attendance marked successfully!");
        await renderAttendance();
        renderDashboard();
        renderClubs();
    });

    const { data: attendance, error } = await supabaseclient
        .from("attendance")
        .select("*")
        .order("attendance_date", { ascending: false });

    if (error) {
        recordsContainer.innerHTML =
            "Error loading attendance: " + escapeHTML(error.message);
        return;
    }

    data.attendance = attendance.map(r => ({
        dbId: r.id,
        studentId: r.student_id,
        date: r.attendance_date,
        status: r.status,
        club: data.students.find(s => s.id === r.student_id)?.club || ""
    }));

    const records = data.attendance.filter(r => {
        const student = data.students.find(s => s.id === r.studentId);

        if (isAdmin()) return true;
        if (currentRole === "Club Leader") return student?.club === "Dance Club";

        return r.studentId === currentStudentId;
    });

    recordsContainer.innerHTML = `
        <h3>Attendance Records (${records.length})</h3>
        <div class="table-wrapper">
            <table>
                <tr>
                    <th>Date</th>
                    <th>Student ID</th>
                    <th>Name</th>
                    <th>Club</th>
                    <th>Status</th>
                    <th>Action</th>
                </tr>
                ${records.map(r => {
                    const student = data.students.find(s => s.id === r.studentId);

                    return `
                        <tr>
                            <td>${escapeHTML(r.date)}</td>
                            <td>${escapeHTML(r.studentId)}</td>
                            <td>${escapeHTML(student?.name || "Unknown")}</td>
                            <td>${escapeHTML(r.club)}</td>
                            <td>${escapeHTML(r.status)}</td>
                            <td>
                                ${isAdmin() ? `
                                    <button onclick="correctAttendance(${r.dbId}, 'Present')">Present</button>
                                    <button onclick="correctAttendance(${r.dbId}, 'Absent')">Absent</button>
                                    <button onclick="correctAttendance(${r.dbId}, 'Sick Leave')">Sick Leave</button>
                                    <button onclick="correctAttendance(${r.dbId}, 'Work Leave')">Work Leave</button>
                                    <button onclick="correctAttendance(${r.dbId}, 'Other Approved Leave')">Other Leave</button>
                                ` : "—"}
                            </td>
                        </tr>
                    `;
                }).join("")}
            </table>
        </div>
    `;
}

async function correctAttendance(id, newStatus) {
    if (!isAdmin()) return;

    const record = data.attendance.find(r => r.dbId === id);
    if (!record) return;

    const reason = prompt("Enter reason for attendance correction:");
    if (reason === null || !reason.trim()) return;

    const { error: historyError } = await supabaseclient
        .from("attendance_correction_history")
        .insert([{
            attendance_id: id,
            old_status: record.status,
            new_status: newStatus,
            correction_reason: reason.trim()
        }]);

    if (historyError) {
        alert("Correction history error: " + historyError.message);
        return;
    }

    const { error } = await supabaseclient
        .from("attendance")
        .update({ status: newStatus })
        .eq("id", id);

    if (error) {
        alert("Update error: " + error.message);
        return;
    }

    alert("Attendance updated!");
    await renderAttendance();
    renderDashboard();
    renderClubs();
}


// =====================================
// LEAVE MANAGEMENT
// =====================================


 // =====================================
 // LEAVE MANAGEMENT - SUPABASE
 // =====================================

async function renderLeaves() {
    const formContainer = document.getElementById("leaveFormContainer");
    const list = document.getElementById("leaveRequests");

    const { data: students, error: studentError } = await supabaseclient
        .from("students")
        .select("student_id, full_name, club_id, clubs(name)");

    if (studentError) {
        formContainer.innerHTML = "Error: " + escapeHTML(studentError.message);
        return;
    }

    data.students = students.map(s => ({
        id: s.student_id,
        name: s.full_name,
        club: s.clubs?.name || "",
        clubId: s.club_id
    }));

    const { data: leaves, error } = await supabaseclient
        .from("leave_requests")
        .select("*")
        .order("created_at", { ascending: false });

    if (error) {
        list.innerHTML = "Error loading leaves: " + escapeHTML(error.message);
        return;
    }

    data.leaves = leaves.map(l => ({
        id: l.id,
        studentId: l.student_id,
        type: l.leave_type,
        start: l.start_date,
        end: l.end_date,
        reason: l.reason || "",
        status: l.status
    }));

    if (currentRole === "Student") {
        formContainer.innerHTML = `
            <h3>Apply for Leave</h3>

            <form id="leaveForm">
                <input value="${escapeHTML(currentStudentId)}" readonly>

                <label>Leave Type</label>
                <select id="leaveType">
                    <option value="Sick Leave">Sick Leave</option>
                    <option value="Work Leave">Work Leave</option>
                    <option value="Other Approved Leave">Other Leave</option>
                </select>

                <label>Start Date</label>
                <input type="date" id="leaveStart" required>

                <label>End Date</label>
                <input type="date" id="leaveEnd" required>

                <textarea id="leaveReason"
                    placeholder="Reason for leave" required></textarea>

                <button type="submit">Submit Leave Request</button>
            </form>
        `;

        document.getElementById("leaveForm").addEventListener("submit", async e => {
            e.preventDefault();

            const start = document.getElementById("leaveStart").value;
            const end = document.getElementById("leaveEnd").value;

            if (end < start) {
                alert("End date cannot be before start date.");
                return;
            }

            const { error } = await supabaseclient
                .from("leave_requests")
                .insert([{
                    student_id: currentStudentId,
                    leave_type: document.getElementById("leaveType").value,
                    start_date: start,
                    end_date: end,
                    reason: document.getElementById("leaveReason").value.trim(),
                    status: "Pending"
                }]);

            if (error) {
                alert("Error: " + error.message);
                return;
            }

            alert("Leave request submitted!");
            await renderLeaves();
        });

    } else {
        formContainer.innerHTML = `
            <p>Students can submit leave requests.
            Admin can review and manage them below.</p>
        `;
    }

    const visibleLeaves = data.leaves.filter(l => {
        if (isAdmin()) return true;

        if (currentRole === "Club Leader") {
            return data.students.find(s => s.id === l.studentId)?.club === "Dance Club";
        }

        return l.studentId === currentStudentId;
    });

    list.innerHTML = `
        <h3>Leave Requests (${visibleLeaves.length})</h3>

        <div class="table-wrapper">
            <table>
                <tr>
                    <th>Student</th>
                    <th>Type</th>
                    <th>Dates</th>
                    <th>Reason</th>
                    <th>Status</th>
                    <th>Action</th>
                </tr>

                ${visibleLeaves.map(l => `
                    <tr>
                        <td>${escapeHTML(
                            data.students.find(s => s.id === l.studentId)?.name || l.studentId
                        )}</td>
                        <td>${escapeHTML(l.type)}</td>
                        <td>${escapeHTML(l.start)} to ${escapeHTML(l.end)}</td>
                        <td>${escapeHTML(l.reason)}</td>
                        <td>${escapeHTML(l.status)}</td>
                        <td>
                            ${isAdmin() && l.status === "Pending" ? `
                                <button onclick="updateLeave(${l.id}, 'Approved')">
                                    Approve
                                </button>
                                <button onclick="updateLeave(${l.id}, 'Rejected')">
                                    Reject
                                </button>
                            ` : "—"}
                        </td>
                    </tr>
                `).join("")}
            </table>
        </div>
    `;
}

// =====================================
// UPDATE LEAVE STATUS
// =====================================

async function updateLeave(id, newStatus) {
    if (!isAdmin()) return;

    const leave = data.leaves.find(l => l.id === id);
    if (!leave || leave.status !== "Pending") return;

    if (newStatus !== "Approved" && newStatus !== "Rejected") return;

    const { error } = await supabaseclient
        .from("leave_requests")
        .update({ status: newStatus })
        .eq("id", id);

    if (error) {
        alert("Leave update error: " + error.message);
        return;
    }

    if (newStatus === "Approved") {
        const student = data.students.find(s => s.id === leave.studentId);

        const start = new Date(leave.start + "T12:00:00");
        const end = new Date(leave.end + "T12:00:00");

        for (let date = new Date(start); date <= end; date.setDate(date.getDate() + 1)) {
            const dateString = [
                date.getFullYear(),
                String(date.getMonth() + 1).padStart(2, "0"),
                String(date.getDate()).padStart(2, "0")
            ].join("-");

            const { data: existing, error: checkError } = await supabaseclient
                .from("attendance")
                .select("id")
                .eq("student_id", leave.studentId)
                .eq("attendance_date", dateString);

            if (checkError) {
                alert("Could not check attendance: " + checkError.message);
                await renderLeaves();
                return;
            }

            if (existing.length > 0) {
                const { error: updateError } = await supabaseclient
                    .from("attendance")
                    .update({ status: leave.type })
                    .eq("student_id", leave.studentId)
                    .eq("attendance_date", dateString);

                if (updateError) {
                    alert("Attendance update error: " + updateError.message);
                    await renderLeaves();
                    return;
                }
            } else {
                const { error: insertError } = await supabaseclient
                    .from("attendance")
                    .insert([{
                        student_id: leave.studentId,
                        club_id: student?.clubId || null,
                        attendance_date: dateString,
                        status: leave.type
                    }]);

                if (insertError) {
                    alert("Attendance insert error: " + insertError.message);
                    await renderLeaves();
                    return;
                }
            }
        }
    }

    alert("Leave request " + newStatus + "!");
    await renderLeaves();
    await renderAttendance();
    renderDashboard();
    renderClubs();
}


// =====================================
// CLUB CHANGE REQUESTS
// =====================================

function renderClubRequests() {
    document.getElementById("clubChangeRequests").innerHTML = `
        <div class="welcome-card">
            <h3>Google Forms Integration</h3>
            <p>Club change responses will appear here after Google Forms and database integration.</p>
            <p>This feature is not connected in the current demo.</p>
        </div>
    `;
}

// =====================================
// PROFILE CORRECTION REQUESTS
// =====================================

function renderProfileRequests() {
    const container = document.getElementById("profileRequests");

    let form = "";

    if (currentRole === "Student") {
        form = `
            <h3>Request Profile Correction</h3>
            <form id="profileForm">
                <input value="${escapeHTML(currentStudentId)}" readonly>
                <select id="profileField">
                    <option>Name</option>
                    <option>House</option>
                </select>
                <input id="profileValue" placeholder="Enter correct information" required>
                <button type="submit">Submit Request</button>
            </form>
        `;
    }

    const requests = data.profileRequests.filter(r =>
        isAdmin() || r.studentId === currentStudentId
    );

    container.innerHTML = `
        ${form}
        <h3>Correction Requests</h3>
        <div class="table-wrapper">
        <table>
            <tr><th>Student ID</th><th>Field</th><th>Requested Value</th><th>Status</th><th>Action</th></tr>
            ${requests.map(r => `
                <tr>
                    <td>${escapeHTML(r.studentId)}</td>
                    <td>${escapeHTML(r.field)}</td>
                    <td>${escapeHTML(r.value)}</td>
                    <td>${escapeHTML(r.status)}</td>
                    <td>
                        ${isAdmin() && r.status === "Pending" ? `
                            <button onclick="updateProfileRequest(${r.id}, 'Approved')">Approve</button>
                            <button onclick="updateProfileRequest(${r.id}, 'Rejected')">Reject</button>
                        ` : "—"}
                    </td>
                </tr>
            `).join("")}
        </table>
        </div>
    `;

    if (currentRole === "Student") {
        document.getElementById("profileForm").addEventListener("submit", e => {
            e.preventDefault();

            data.profileRequests.push({
                id: Date.now(),
                studentId: currentStudentId,
                field: document.getElementById("profileField").value,
                value: document.getElementById("profileValue").value.trim(),
                status: "Pending"
            });

            saveData();
            renderAll();
            alert("Correction request submitted!");
        });
    }
}

function updateProfileRequest(id, status) {
    if (!isAdmin()) return;

    const request = data.profileRequests.find(r => r.id === id);
    if (!request) return;

    request.status = status;

    if (status === "Approved") {
        const student = getStudent(request.studentId);

        if (student) {
            if (request.field === "Name") student.name = request.value;
            if (request.field === "House") student.house = request.value;
        }
    }

    saveData();
    renderAll();
}

// =====================================
// REPORTS
// =====================================

function renderReports() {
    const filters = document.getElementById("reportFilters");
    const content = document.getElementById("reportContent");
    const downloads = document.getElementById("reportDownloads");

    filters.innerHTML = `
        <label>Choose Club</label>
        <select id="reportClub">
            <option value="">All Clubs</option>
            ${CLUBS.map(c => `<option>${escapeHTML(c)}</option>`).join("")}
        </select>
        <label>Choose Month</label>
        <input type="month" id="reportMonth" value="${today().slice(0, 7)}">
        <button id="generateReport">Generate Report</button>
    `;

    downloads.innerHTML = `
        <button id="downloadCSV">Download CSV (Excel compatible)</button>
        <button id="printReport">Print / Save as PDF</button>
    `;

    function generate() {
        const club = document.getElementById("reportClub").value;
        const month = document.getElementById("reportMonth").value;

        let records = data.attendance.filter(r => {
            const student = getStudent(r.studentId);

            if (!student) return false;
            if (!isAdmin() && currentRole === "Club Leader" && student.club !== "Dance Club") return false;
            if (currentRole === "Student" && r.studentId !== currentStudentId) return false;
            if (club && r.club !== club) return false;
            if (month && !r.date.startsWith(month)) return false;

            return true;
        });

        content.innerHTML = `
            <h3>Attendance Report</h3>
            <div class="table-wrapper">
            <table>
                <tr><th>Date</th><th>Student</th><th>Club</th><th>Status</th></tr>
                ${records.map(r => `
                    <tr>
                        <td>${escapeHTML(r.date)}</td>
                        <td>${escapeHTML(getStudent(r.studentId)?.name || r.studentId)}</td>
                        <td>${escapeHTML(r.club)}</td>
                        <td>${escapeHTML(r.status)}</td>
                    </tr>
                `).join("")}
            </table>
            </div>
            <p>Total records: ${records.length}</p>
        `;

        return records;
    }

    document.getElementById("generateReport").addEventListener("click", generate);

    document.getElementById("downloadCSV").addEventListener("click", () => {
        const records = generate();
        const rows = [
            ["Date", "Student ID", "Student Name", "Club", "Status"],
            ...records.map(r => [
                r.date,
                r.studentId,
                getStudent(r.studentId)?.name || "",
                r.club,
                r.status
            ])
        ];

        const csv = rows.map(row =>
            row.map(value => `"${String(value).replace(/"/g, '""')}"`).join(",")
        ).join("\n");

        const blob = new Blob(["\uFEFF" + csv], {
            type: "text/csv;charset=utf-8;"
        });

        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = "masti-attendance-report.csv";
        link.click();
        URL.revokeObjectURL(url);
    });

    document.getElementById("printReport").addEventListener("click", () => {
        generate();
        window.print();
    });

    generate();
}

// =====================================
// SETTINGS
// =====================================

function renderSettings() {
    document.getElementById("settingsContent").innerHTML = `
        <div class="welcome-card">
            <h3>Demo Role Selection</h3>
            <p>This is only a prototype role switch. It is not secure login or real permission control.</p>

            <label>Choose role</label>
            <select id="roleSelect">
                <option ${currentRole === "Admin" ? "selected" : ""}>Admin</option>
                <option ${currentRole === "Recreation Coordinator" ? "selected" : ""}>Recreation Coordinator</option>
                <option ${currentRole === "Club Leader" ? "selected" : ""}>Club Leader</option>
                <option ${currentRole === "Student" ? "selected" : ""}>Student</option>
            </select>

            <label>Student account</label>
            <select id="accountSelect">
                ${data.students.map(s => `
                    <option value="${escapeHTML(s.id)}" ${s.id === currentStudentId ? "selected" : ""}>
                        ${escapeHTML(s.name)} (${escapeHTML(s.id)})
                    </option>
                `).join("")}
            </select>

            <button id="saveRole">Switch Demo Role</button>
        </div>

        <div class="welcome-card">
            <h3>Data Storage</h3>
            <p>This prototype saves data in this browser using localStorage.</p>
            <p>It does not sync with other devices or users.</p>
            <p>Do not enter real student information until a secure database and login system are connected.</p>
        </div>

        <div class="welcome-card">
            <h3>Integrations not connected yet</h3>
            <p>Google Forms import, QR scanning, secure login and automatic shared attendance require backend integration.</p>
        </div>
    `;

    document.getElementById("saveRole").addEventListener("click", () => {
        currentRole = document.getElementById("roleSelect").value;
        currentStudentId = document.getElementById("accountSelect").value;

        document.getElementById("userName").textContent =
            getStudent(currentStudentId)?.name || "Guest";

        document.getElementById("userRole").textContent = currentRole;

        showPage("dashboard");
    });
}

// =====================================
// RENDER EVERYTHING
// =====================================

function renderAll() {
    renderDashboard();
    renderStudents();
    renderClubs();
    renderAttendance();
    renderLeaves();
    renderClubRequests();
    renderProfileRequests();
    renderReports();
    renderSettings();
}

// =====================================
// NAVIGATION
// =====================================

document.getElementById("openPortalBtn").addEventListener("click", openPortal);
document.getElementById("exploreBtn").addEventListener("click", openPortal);
document.getElementById("homeBtn").addEventListener("click", goHome);

document.querySelectorAll("[data-page]").forEach(button => {
    button.addEventListener("click", () => {
        showPage(button.dataset.page);
    });
});

// =====================================
// START
// =====================================

document.getElementById("userName").textContent =
    getStudent(currentStudentId)?.name || "Guest";

document.getElementById("userRole").textContent = currentRole;

saveData();
renderAll();

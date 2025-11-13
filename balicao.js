let db;

const request = indexedDB.open("EduCloudDB", 2);

request.onupgradeneeded = (event) => {
    db = event.target.result;

    if (db.objectStoreNames.contains("students")) {
        db.deleteObjectStore("students");
    }

    const store = db.createObjectStore("students", { keyPath: "studentId" });

    store.createIndex("name", "fullName", { unique: false });
    store.createIndex("email", "email", { unique: false });
    store.createIndex("course", "course", { unique: false });
};

request.onsuccess = (event) => {
    db = event.target.result;
    displayStudents();
};

request.onerror = () => alert("Error opening IndexedDB!");

document.getElementById("studentForm").addEventListener("submit", function (e) {
    e.preventDefault();

    const record = {
        studentId: studentId.value.trim(),
        fullName: fullName.value.trim(),
        course: course.value.trim(),
        yearLevel: yearLevel.value,
        email: email.value.trim(),
    };

    if (!record.fullName || !record.studentId || !record.course || !record.yearLevel || !record.email) {
        alert("All fields are required!");
        return;
    }

    const tx = db.transaction(["students"], "readwrite");
    const store = tx.objectStore("students");

    store.put(record);

    tx.oncomplete = () => {
        alert("Record saved successfully!");
        resetForm();
        displayStudents();
    };
});

function displayStudents(filter = "") {
    const tbody = document.querySelector("#studentTable tbody");
    tbody.innerHTML = "";

    const tx = db.transaction(["students"], "readonly");
    const store = tx.objectStore("students");

    store.openCursor().onsuccess = (e) => {
        const cursor = e.target.result;
        if (cursor) {
            const s = cursor.value;

            if (
                s.fullName.toLowerCase().includes(filter.toLowerCase()) ||
                s.studentId.toLowerCase().includes(filter.toLowerCase()) ||
                s.course.toLowerCase().includes(filter.toLowerCase()) ||
                s.yearLevel.toLowerCase().includes(filter.toLowerCase())
            ) {
                const row = document.createElement("tr");
                row.innerHTML = `
                    <td>${s.fullName}</td>
                    <td>${s.studentId}</td>
                    <td>${s.course}</td>
                    <td>${s.yearLevel}</td>
                    <td>${s.email}</td>
                    <td>
                        <div class="action-buttons">
                            <button onclick="editStudent('${s.studentId}')">Edit</button>
                            <button onclick="deleteStudent('${s.studentId}')">Delete</button>
                        </div>
                    </td>
                `;
                tbody.appendChild(row);
            }
            cursor.continue();
        }
    };
}

function editStudent(id) {
    const tx = db.transaction(["students"], "readonly");
    const store = tx.objectStore("students");

    const req = store.get(id);
    req.onsuccess = () => {
        const s = req.result;

        fullName.value = s.fullName;
        studentId.value = s.studentId;
        course.value = s.course;
        yearLevel.value = s.yearLevel;
        email.value = s.email;

        editId.value = s.studentId;
        formTitle.innerText = "Edit Student";
        submitBtn.innerText = "Update Record";
        cancelEdit.style.display = "inline-block";
    };
}

cancelEdit.addEventListener("click", resetForm);

function resetForm() {
    studentForm.reset();
    formTitle.innerText = "Add New Student";
    submitBtn.innerText = "Add Student";
    editId.value = "";
    cancelEdit.style.display = "none";
}

function deleteStudent(id) {
    if (confirm("Delete this student record?")) {
        const tx = db.transaction(["students"], "readwrite");
        tx.objectStore("students").delete(id);

        tx.oncomplete = () => displayStudents();
    }
}

window.onload = function () {
    searchBar.addEventListener("input", (e) => {
        displayStudents(e.target.value.trim());
    });
};

document.getElementById("sortName").addEventListener("click", () => sortTable(0));
document.getElementById("sortId").addEventListener("click", () => sortTable(1));

function sortTable(colIndex) {
    const table = document.getElementById("studentTable");
    const tbody = table.tBodies[0];

    const rows = Array.from(tbody.querySelectorAll("tr"));
    const asc = table.getAttribute("data-sort") !== "asc";

    rows.sort((a, b) => {
        const A = a.cells[colIndex].innerText.toLowerCase();
        const B = b.cells[colIndex].innerText.toLowerCase();
        return asc ? A.localeCompare(B) : B.localeCompare(A);
    });

    table.setAttribute("data-sort", asc ? "asc" : "desc");
    rows.forEach(r => tbody.appendChild(r));
}
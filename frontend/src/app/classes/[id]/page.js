"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import AttendanceBadge from "../../../components/AttendanceBadge";
import {
  addStudent,
  getAttendance,
  getClassById,
  getStudents,
  getStudentAttendance,
  getStudentAttendanceSummary,
  submitManualAttendance,
  updateClass,
  updateStudent
} from "../../../api/client";
import AuthGate from "../../../components/AuthGate";

export default function ClassDetailPage() {
  const params = useParams();
  const classId = params?.id;
  const [classInfo, setClassInfo] = useState(null);
  const [students, setStudents] = useState([]);
  const [records, setRecords] = useState({});
  const [savedRecords, setSavedRecords] = useState({});
  const [activeStudent, setActiveStudent] = useState(null);
  const [history, setHistory] = useState([]);
  const [historyMonth, setHistoryMonth] = useState("");
  const [summary, setSummary] = useState({ present_days: 0, total_records: 0 });
  const [editStudent, setEditStudent] = useState(null);
  const [editForm, setEditForm] = useState({ name: "", roll_no: "", rfid_uid: "" });
  const [form, setForm] = useState({ name: "", roll_no: "", rfid_uid: "" });
  const [classForm, setClassForm] = useState({ class_name: "" });
  const [status, setStatus] = useState("");

  const today = new Date().toISOString().slice(0, 10);

  async function loadData() {
    if (!classId) return;

    try {
      const classData = await getClassById(classId);
      setClassInfo(classData.class);
      setClassForm({ class_name: classData.class?.class_name || "" });
      const studentData = await getStudents(classId);
      setStudents(studentData.students || []);
      const attendanceData = await getAttendance(classId, today);
      const map = {};
      (attendanceData.attendance || []).forEach((item) => {
        map[item.student_id] = item.status;
      });
      setSavedRecords(map);
      setRecords({ ...map });
    } catch (error) {
      setStatus("Failed to load class data.");
    }
  }

  useEffect(() => {
    loadData();
  }, [classId]);

  async function handleSubmit(event) {
    event.preventDefault();
    if (!form.rfid_uid) {
      setStatus("RFID UID is required.");
      return;
    }
    setStatus("Saving student...");

    try {
      await addStudent(classId, form);
      setForm({ name: "", roll_no: "", rfid_uid: "" });
      setStatus("Student added.");
      loadData();
    } catch (error) {
      setStatus("Could not add student.");
    }
  }

  async function handleClassUpdate(event) {
    event.preventDefault();
    if (!classForm.class_name) {
      setStatus("Class name is required.");
      return;
    }

    setStatus("Updating class...");
    try {
      await updateClass(classId, classForm);
      setStatus("Class updated.");
      await loadData();
    } catch (error) {
      setStatus("Failed to update class.");
    }
  }

  function toggleStatus(studentId) {
    if (savedRecords[studentId]) {
      return;
    }
    setRecords((prev) => {
      const current = prev[studentId] || "absent";
      const next = current === "present" ? "absent" : "present";
      return { ...prev, [studentId]: next };
    });
  }

  async function saveAttendance() {
    const payload = {
      class_id: classId,
      date: today,
      records: students.map((student) => ({
        student_id: student.id,
        status: records[student.id] || "absent"
      }))
    };

    setStatus("Saving attendance...");
    try {
      await submitManualAttendance(payload);
      setStatus("Attendance saved.");
      await loadData();
    } catch (error) {
      setStatus("Failed to save attendance.");
    }
  }

  function exportCsv() {
    if (!students.length) {
      return;
    }

    const rows = [
      ["student_id", "name", "roll_no", "status", "date"],
      ...students.map((student) => [
        student.id,
        student.name,
        student.roll_no,
        records[student.id] || "absent",
        today
      ])
    ];

    const csv = rows
      .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${classInfo?.class_name || "class"}-attendance-${today}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  async function openHistory(student) {
    setActiveStudent(student);
    const currentMonth = new Date().toISOString().slice(0, 7);
    setHistoryMonth(currentMonth);
    try {
      const data = await getStudentAttendance(student.id, 200);
      setHistory(data.attendance || []);
      const summaryData = await getStudentAttendanceSummary(student.id, currentMonth);
      setSummary({
        present_days: summaryData.present_days || 0,
        total_records: summaryData.total_records || 0
      });
    } catch (error) {
      setHistory([]);
      setSummary({ present_days: 0, total_records: 0 });
    }
  }

  function openEditStudent(student) {
    setEditStudent(student);
    setEditForm({
      name: student.name,
      roll_no: student.roll_no,
      rfid_uid: student.rfid_uid || ""
    });
  }

  function closeEditStudent() {
    setEditStudent(null);
  }

  async function handleEditStudent(event) {
    event.preventDefault();
    if (!editStudent) {
      return;
    }
    if (!editForm.name || !editForm.roll_no || !editForm.rfid_uid) {
      setStatus("All student fields are required.");
      return;
    }

    setStatus("Updating student...");
    try {
      await updateStudent(editStudent.id, {
        ...editForm,
        class_id: classId
      });
      setStatus("Student updated.");
      closeEditStudent();
      await loadData();
    } catch (error) {
      setStatus("Failed to update student.");
    }
  }

  function closeHistory() {
    setActiveStudent(null);
    setHistory([]);
    setSummary({ present_days: 0, total_records: 0 });
  }

  async function handleMonthChange(event) {
    const value = event.target.value;
    setHistoryMonth(value);
    if (!activeStudent) {
      return;
    }

    try {
      const summaryData = await getStudentAttendanceSummary(activeStudent.id, value);
      setSummary({
        present_days: summaryData.present_days || 0,
        total_records: summaryData.total_records || 0
      });
    } catch (error) {
      setSummary({ present_days: 0, total_records: 0 });
    }
  }

  const presentCount = students.filter((student) => records[student.id] === "present").length;

  return (
    <AuthGate>
      <main className="surface fade-in">
        <h1>{classInfo ? classInfo.class_name : "Class"}</h1>
        {status && <p className="notice">{status}</p>}

        <section className="main-card">
          <h2>Edit class</h2>
          <form className="grid two" onSubmit={handleClassUpdate}>
            <input
              className="input"
              placeholder="Class name"
              value={classForm.class_name}
              onChange={(event) => setClassForm({ class_name: event.target.value })}
            />
            <button className="button secondary" type="submit">
              Update class
            </button>
          </form>
        </section>

        <section className="main-card">
          <h2>Add student</h2>
          <form className="grid two" onSubmit={handleSubmit}>
            <input
              className="input"
              placeholder="Student name"
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
            />
            <input
              className="input"
              placeholder="Roll number"
              value={form.roll_no}
              onChange={(event) => setForm({ ...form, roll_no: event.target.value })}
            />
            <input
              className="input"
              placeholder="RFID UID (required)"
              value={form.rfid_uid}
              onChange={(event) => setForm({ ...form, rfid_uid: event.target.value })}
            />
            <button className="button" type="submit">
              Add student
            </button>
          </form>
        </section>

        <section className="main-card">
          <h2>Today&apos;s attendance</h2>
          <p className="hero-subtitle">
            Present: {presentCount} / {students.length}
          </p>
          <div className="grid two">
            <button className="button secondary" type="button" onClick={saveAttendance}>
              Save attendance
            </button>
            <button className="button" type="button" onClick={exportCsv} disabled={!students.length}>
              Export CSV
            </button>
          </div>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Roll</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {students.map((student) => {
                  const isSaved = Boolean(savedRecords[student.id]);
                  return (
                    <tr key={student.id}>
                      <td data-label="Student">
                        <button
                          className="button ghost name-button"
                          type="button"
                          onClick={() => openHistory(student)}
                        >
                          {student.name}
                        </button>
                      </td>
                      <td data-label="Roll">{student.roll_no}</td>
                      <td data-label="Status">
                        <AttendanceBadge status={records[student.id] || "absent"} />
                      </td>
                      <td data-label="Action">
                        <div className="action-buttons">
                          {isSaved ? null : (
                            <button className="button" type="button" onClick={() => toggleStatus(student.id)}>
                              {records[student.id] === "present" ? "Mark absent" : "Mark present"}
                            </button>
                          )}
                          <button className="button ghost" type="button" onClick={() => openEditStudent(student)}>
                            Edit
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </main>
      {activeStudent ? (
        <div className="modal-backdrop" onClick={closeHistory}>
          <div className="modal" onClick={(event) => event.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h3>{activeStudent.name}</h3>
                <p className="modal-subtitle">Attendance history</p>
              </div>
              <button className="button ghost" type="button" onClick={closeHistory}>
                Close
              </button>
            </div>
            <div className="modal-body">
              <div className="history-controls">
                <input
                  className="input"
                  type="month"
                  value={historyMonth}
                  onChange={handleMonthChange}
                />
                <div className="history-summary">
                  <span className="chip">Present: {summary.present_days}</span>
                  <span className="chip">Records: {summary.total_records}</span>
                </div>
              </div>
              {history.length === 0 ? (
                <p className="notice">No attendance yet.</p>
              ) : (
                <div className="history-list">
                  {history
                    .filter((item) => (historyMonth ? item.date.startsWith(historyMonth) : true))
                    .map((item) => (
                      <div key={`${item.date}-${item.timestamp}`} className="history-item">
                        <div className="history-date">{item.date}</div>
                        <div className="history-meta">
                          <AttendanceBadge status={item.status} source={item.source} />
                          <span className="chip">{item.source}</span>
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : null}
      {editStudent ? (
        <div className="modal-backdrop" onClick={closeEditStudent}>
          <div className="modal" onClick={(event) => event.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h3>Edit student</h3>
                <p className="modal-subtitle">Update student details.</p>
              </div>
              <button className="button ghost" type="button" onClick={closeEditStudent}>
                Close
              </button>
            </div>
            <div className="modal-body">
              <form className="grid" onSubmit={handleEditStudent}>
                <input
                  className="input"
                  placeholder="Student name"
                  value={editForm.name}
                  onChange={(event) => setEditForm({ ...editForm, name: event.target.value })}
                />
                <input
                  className="input"
                  placeholder="Roll number"
                  value={editForm.roll_no}
                  onChange={(event) => setEditForm({ ...editForm, roll_no: event.target.value })}
                />
                <input
                  className="input"
                  placeholder="RFID UID"
                  value={editForm.rfid_uid}
                  onChange={(event) => setEditForm({ ...editForm, rfid_uid: event.target.value })}
                />
                <button className="button" type="submit">
                  Save changes
                </button>
              </form>
            </div>
          </div>
        </div>
      ) : null}
    </AuthGate>
  );
}

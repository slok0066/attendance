const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:4000";

function getToken() {
  if (typeof window === "undefined") {
    return null;
  }
  return localStorage.getItem("token");
}

function setToken(token) {
  if (typeof window === "undefined") {
    return;
  }
  localStorage.setItem("token", token);
}

async function apiFetch(path, options = {}) {
  const token = getToken();
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {})
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  // Remove trailing slash from base URL if present to avoid double slashes
  const baseUrl = API_BASE_URL.replace(/\/$/, "");
  const response = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    if (response.status === 401) {
      if (typeof window !== "undefined") {
        localStorage.removeItem("token");
        window.location.href = "/login";
      }
    }
    throw new Error(data.error || "request_failed");
  }

  return data;
}

async function login(payload) {
  const data = await apiFetch("/auth/login", {
    method: "POST",
    body: JSON.stringify(payload)
  });

  if (data.token) {
    setToken(data.token);
  }

  return data;
}

async function getClasses() {
  return apiFetch("/classes");
}

async function createClass(payload) {
  return apiFetch("/classes", {
    method: "POST",
    body: JSON.stringify(payload)
  });
}

async function getClassById(id) {
  return apiFetch(`/classes/${id}`);
}

async function updateClass(id, payload) {
  return apiFetch(`/classes/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload)
  });
}

async function getStudents(classId) {
  return apiFetch(`/classes/${classId}/students`);
}

async function getStudentAttendance(studentId, limit = 30) {
  const params = new URLSearchParams({ limit: String(limit) });
  return apiFetch(`/students/${studentId}/attendance?${params.toString()}`);
}

async function getStudentAttendanceSummary(studentId, month) {
  const params = new URLSearchParams({ month });
  return apiFetch(`/students/${studentId}/attendance-summary?${params.toString()}`);
}

async function addStudent(classId, payload) {
  return apiFetch(`/classes/${classId}/students`, {
    method: "POST",
    body: JSON.stringify(payload)
  });
}

async function updateStudent(studentId, payload) {
  return apiFetch(`/students/${studentId}`, {
    method: "PUT",
    body: JSON.stringify(payload)
  });
}

async function deleteStudent(studentId) {
  return apiFetch(`/students/${studentId}`, {
    method: "DELETE"
  });
}

async function getAttendance(classId, date) {
  const params = new URLSearchParams({ class_id: classId, date });
  return apiFetch(`/attendance?${params.toString()}`);
}

async function submitManualAttendance(payload) {
  return apiFetch("/attendance/manual", {
    method: "POST",
    body: JSON.stringify(payload)
  });
}

export {
  API_BASE_URL,
  getToken,
  login,
  getClasses,
  createClass,
  getClassById,
  updateClass,
  getStudents,
  addStudent,
  getStudentAttendance,
  getStudentAttendanceSummary,
  updateStudent,
  deleteStudent,
  getAttendance,
  submitManualAttendance
};

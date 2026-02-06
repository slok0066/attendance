const express = require("express");

const { query, pool } = require("../db/neon");
const { authMiddleware } = require("../middleware/auth");

const router = express.Router();

function normalizeDate(dateInput) {
  const dateObj = dateInput ? new Date(dateInput) : new Date();
  if (Number.isNaN(dateObj.getTime())) {
    return null;
  }
  return dateObj.toISOString().slice(0, 10);
}

router.post("/rfid", async (req, res) => {
  const { rfid_uid, class_id, timestamp } = req.body || {};

  if (!rfid_uid || !class_id || !timestamp) {
    return res.status(400).json({ error: "missing_fields" });
  }

  const attendanceDate = normalizeDate(timestamp);

  if (!attendanceDate) {
    return res.status(400).json({ error: "invalid_timestamp" });
  }

  try {
    const studentResult = await query(
      "SELECT id, class_id FROM students WHERE rfid_uid = $1",
      [rfid_uid]
    );

    const student = studentResult.rows[0];

    if (!student || String(student.class_id) !== String(class_id)) {
      return res.json({ status: "invalid_card" });
    }

    const insertResult = await query(
      "INSERT INTO attendance (student_id, class_id, date, status, source, timestamp) VALUES ($1, $2, $3, 'present', 'RFID', $4) ON CONFLICT (student_id, class_id, date) DO NOTHING RETURNING id",
      [student.id, class_id, attendanceDate, timestamp]
    );

    if (insertResult.rowCount === 0) {
      return res.json({ status: "already_marked" });
    }

    return res.json({ status: "success" });
  } catch (error) {
    return res.status(500).json({ error: "server_error" });
  }
});

router.post("/manual", authMiddleware, async (req, res) => {
  const { class_id, date, records } = req.body || {};

  if (!class_id || !date || !Array.isArray(records)) {
    return res.status(400).json({ error: "missing_fields" });
  }

  const attendanceDate = normalizeDate(date);

  if (!attendanceDate) {
    return res.status(400).json({ error: "invalid_date" });
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const results = [];

    for (const record of records) {
      const { student_id, status } = record || {};

      if (!student_id || !status || !["present", "absent"].includes(status)) {
        results.push({ student_id, status: "invalid" });
        continue;
      }

      const studentCheck = await client.query(
        "SELECT id FROM students WHERE id = $1 AND class_id = $2",
        [student_id, class_id]
      );

      if (!studentCheck.rows[0]) {
        results.push({ student_id, status: "invalid" });
        continue;
      }

      await client.query(
        "INSERT INTO attendance (student_id, class_id, date, status, source, timestamp) VALUES ($1, $2, $3, $4, 'MANUAL', NOW()) ON CONFLICT (student_id, class_id, date) DO UPDATE SET status = EXCLUDED.status, source = 'MANUAL', timestamp = NOW()",
        [student_id, class_id, attendanceDate, status]
      );

      results.push({ student_id, status: "ok" });
    }

    await client.query("COMMIT");

    return res.json({ results });
  } catch (error) {
    await client.query("ROLLBACK");
    return res.status(500).json({ error: "server_error" });
  } finally {
    client.release();
  }
});

router.get("/", authMiddleware, async (req, res) => {
  const { class_id, date } = req.query || {};

  if (!class_id || !date) {
    return res.status(400).json({ error: "missing_fields" });
  }

  const attendanceDate = normalizeDate(date);

  if (!attendanceDate) {
    return res.status(400).json({ error: "invalid_date" });
  }

  try {
    const result = await query(
      "SELECT attendance.*, students.name, students.roll_no FROM attendance JOIN students ON attendance.student_id = students.id WHERE attendance.class_id = $1 AND attendance.date = $2 ORDER BY students.roll_no ASC",
      [class_id, attendanceDate]
    );

    return res.json({ attendance: result.rows });
  } catch (error) {
    return res.status(500).json({ error: "server_error" });
  }
});

module.exports = router;

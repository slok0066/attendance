const express = require("express");

const { query } = require("../db/neon");

const router = express.Router();

router.post("/classes/:id/students", async (req, res) => {
  const { id } = req.params;
  const { name, roll_no, rfid_uid } = req.body || {};

  if (!name || !roll_no || !rfid_uid) {
    return res.status(400).json({ error: "missing_fields" });
  }

  try {
    const result = await query(
      "INSERT INTO students (name, roll_no, rfid_uid, class_id) VALUES ($1, $2, $3, $4) RETURNING *",
      [name, roll_no, rfid_uid, id]
    );

    return res.status(201).json({ student: result.rows[0] });
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({ error: "rfid_exists" });
    }

    return res.status(500).json({ error: "server_error" });
  }
});

router.get("/classes/:id/students", async (req, res) => {
  const { id } = req.params;

  try {
    const result = await query(
      "SELECT * FROM students WHERE class_id = $1 ORDER BY created_at DESC",
      [id]
    );

    return res.json({ students: result.rows });
  } catch (error) {
    return res.status(500).json({ error: "server_error" });
  }
});

router.get("/students/:id/attendance", async (req, res) => {
  const { id } = req.params;
  const limit = Math.min(Number(req.query.limit || 30), 100);

  try {
    const result = await query(
      "SELECT date, status, source, timestamp, class_id FROM attendance WHERE student_id = $1 ORDER BY date DESC LIMIT $2",
      [id, limit]
    );

    return res.json({ attendance: result.rows });
  } catch (error) {
    return res.status(500).json({ error: "server_error" });
  }
});

router.get("/students/:id/attendance-summary", async (req, res) => {
  const { id } = req.params;
  const { month } = req.query || {};

  if (!month || typeof month !== "string" || !/^[0-9]{4}-[0-9]{2}$/.test(month)) {
    return res.status(400).json({ error: "invalid_month" });
  }

  const [yearStr, monthStr] = month.split("-");
  const year = Number(yearStr);
  const monthNum = Number(monthStr);

  if (!year || monthNum < 1 || monthNum > 12) {
    return res.status(400).json({ error: "invalid_month" });
  }

  const startDate = `${yearStr}-${monthStr}-01`;
  const nextYear = monthNum === 12 ? year + 1 : year;
  const nextMonth = monthNum === 12 ? 1 : monthNum + 1;
  const nextMonthStr = String(nextMonth).padStart(2, "0");
  const endDate = `${nextYear}-${nextMonthStr}-01`;

  try {
    const result = await query(
      "SELECT COUNT(*) FILTER (WHERE status = 'present') AS present_days, COUNT(*) AS total_records FROM attendance WHERE student_id = $1 AND date >= $2 AND date < $3",
      [id, startDate, endDate]
    );

    return res.json({
      month,
      present_days: Number(result.rows[0]?.present_days || 0),
      total_records: Number(result.rows[0]?.total_records || 0)
    });
  } catch (error) {
    return res.status(500).json({ error: "server_error" });
  }
});

router.put("/students/:id", async (req, res) => {
  const { id } = req.params;
  const { name, roll_no, rfid_uid, class_id } = req.body || {};

  if (!name || !roll_no || !class_id || !rfid_uid) {
    return res.status(400).json({ error: "missing_fields" });
  }

  try {
    const result = await query(
      "UPDATE students SET name = $1, roll_no = $2, rfid_uid = $3, class_id = $4 WHERE id = $5 RETURNING *",
      [name, roll_no, rfid_uid, class_id, id]
    );

    if (!result.rows[0]) {
      return res.status(404).json({ error: "not_found" });
    }

    return res.json({ student: result.rows[0] });
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({ error: "rfid_exists" });
    }

    return res.status(500).json({ error: "server_error" });
  }
});

router.delete("/students/:id", async (req, res) => {
  const { id } = req.params;

  try {
    const result = await query("DELETE FROM students WHERE id = $1 RETURNING id", [id]);

    if (!result.rows[0]) {
      return res.status(404).json({ error: "not_found" });
    }

    return res.json({ deleted: true });
  } catch (error) {
    return res.status(500).json({ error: "server_error" });
  }
});

module.exports = router;

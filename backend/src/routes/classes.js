const express = require("express");

const { query } = require("../db/neon");

const router = express.Router();

router.post("/", async (req, res) => {
  const { class_name } = req.body || {};

  if (!class_name) {
    return res.status(400).json({ error: "missing_fields" });
  }

  try {
    const result = await query(
      "INSERT INTO classes (class_name) VALUES ($1) RETURNING *",
      [class_name]
    );

    return res.status(201).json({ class: result.rows[0] });
  } catch (error) {
    return res.status(500).json({ error: "server_error" });
  }
});

router.get("/", async (req, res) => {
  try {
    const result = await query("SELECT * FROM classes ORDER BY created_at DESC");
    return res.json({ classes: result.rows });
  } catch (error) {
    return res.status(500).json({ error: "server_error" });
  }
});

router.get("/:id", async (req, res) => {
  const { id } = req.params;

  try {
    const result = await query("SELECT * FROM classes WHERE id = $1", [id]);
    const classItem = result.rows[0];

    if (!classItem) {
      return res.status(404).json({ error: "not_found" });
    }

    return res.json({ class: classItem });
  } catch (error) {
    return res.status(500).json({ error: "server_error" });
  }
});

router.put("/:id", async (req, res) => {
  const { id } = req.params;
  const { class_name } = req.body || {};

  if (!class_name) {
    return res.status(400).json({ error: "missing_fields" });
  }

  try {
    const result = await query(
      "UPDATE classes SET class_name = $1 WHERE id = $2 RETURNING *",
      [class_name, id]
    );

    if (!result.rows[0]) {
      return res.status(404).json({ error: "not_found" });
    }

    return res.json({ class: result.rows[0] });
  } catch (error) {
    return res.status(500).json({ error: "server_error" });
  }
});

module.exports = router;

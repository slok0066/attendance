require("dotenv").config();

const express = require("express");
const cors = require("cors");

const { authMiddleware } = require("./middleware/auth");
const authRoutes = require("./routes/auth");
const classRoutes = require("./routes/classes");
const studentRoutes = require("./routes/students");
const attendanceRoutes = require("./routes/attendance");

const app = express();

app.use(cors());
app.use(express.json());

app.use("/auth", authRoutes);
app.use("/classes", authMiddleware, classRoutes);
app.use("/attendance", attendanceRoutes);
app.use("/", authMiddleware, studentRoutes);

app.get("/health", (req, res) => {
  res.json({ ok: true });
});

const port = Number(process.env.PORT || 4000);

app.listen(port, () => {
  console.log(`Server listening on ${port}`);
});

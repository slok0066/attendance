require("dotenv").config();

const bcrypt = require("bcryptjs");
const { pool } = require("../src/db/neon");

async function run() {
  const [name, email, password] = process.argv.slice(2);

  if (!name || !email || !password) {
    console.error("Usage: node scripts/create-user.js <name> <email> <password>");
    process.exit(1);
  }

  try {
    const passwordHash = await bcrypt.hash(password, 10);
    const result = await pool.query(
      "INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING id, name, email",
      [name, email, passwordHash]
    );

    console.log("User created:", result.rows[0]);
  } catch (error) {
    if (error.code === "23505") {
      console.error("Email already exists.");
    } else {
      console.error("Failed to create user.");
    }
    process.exit(1);
  } finally {
    await pool.end();
  }
}

run();

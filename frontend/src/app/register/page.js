"use client";

import { useState } from "react";
import { register } from "../../api/client";

export default function RegisterPage() {
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [status, setStatus] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setStatus("Creating account...");

    try {
      await register(form);
      setStatus("Registered. You can log in now.");
    } catch (error) {
      setStatus("Registration failed.");
    }
  }

  return (
    <main className="surface fade-in">
      <h1>Register</h1>
      <p className="hero-subtitle">Create a simple account to start tracking attendance.</p>
      <form className="grid" onSubmit={handleSubmit}>
        <input
          className="input"
          placeholder="Name"
          value={form.name}
          onChange={(event) => setForm({ ...form, name: event.target.value })}
        />
        <input
          className="input"
          placeholder="Email"
          value={form.email}
          onChange={(event) => setForm({ ...form, email: event.target.value })}
        />
        <input
          className="input"
          placeholder="Password"
          type="password"
          value={form.password}
          onChange={(event) => setForm({ ...form, password: event.target.value })}
        />
        <button className="button" type="submit">
          Create account
        </button>
      </form>
      {status && <p className="notice">{status}</p>}
    </main>
  );
}

"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { login } from "../../api/client";
import { getToken } from "../../api/client";

export default function LoginPage() {
  const [form, setForm] = useState({ email: "", password: "" });
  const [status, setStatus] = useState("");
  const router = useRouter();

  useEffect(() => {
    if (getToken()) {
      router.replace("/classes");
    }
  }, [router]);

  async function handleSubmit(event) {
    event.preventDefault();
    setStatus("Signing in...");

    try {
      await login(form);
      setStatus("Logged in. Redirecting...");
      router.replace("/classes");
    } catch (error) {
      setStatus("Login failed.");
    }
  }

  return (
    <main className="surface fade-in">
      <h1>Login</h1>
      <p className="hero-subtitle">Sign in to manage classes, students, and attendance.</p>
      <form className="grid" onSubmit={handleSubmit}>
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
          Sign in
        </button>
      </form>
      {status && <p className="notice">{status}</p>}
    </main>
  );
}

"use client";

import { useEffect, useState } from "react";
import { createClass, getClasses } from "../../api/client";
import AuthGate from "../../components/AuthGate";

export default function ClassesPage() {
  const [classes, setClasses] = useState([]);
  const [form, setForm] = useState({ class_name: "" });
  const [status, setStatus] = useState("");

  async function loadClasses() {
    try {
      const data = await getClasses();
      setClasses(data.classes || []);
    } catch (error) {
      setStatus("Failed to load classes.");
    }
  }

  useEffect(() => {
    loadClasses();
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    setStatus("Saving...");

    try {
      await createClass(form);
      setForm({ class_name: "" });
      setStatus("Class created.");
      loadClasses();
    } catch (error) {
      setStatus("Could not create class.");
    }
  }

  return (
    <AuthGate>
      <main className="surface fade-in">
        <h1>Classes</h1>
        <p className="hero-subtitle">Create a class, then add students and start scanning.</p>
        <form className="grid two" onSubmit={handleSubmit}>
          <input
            className="input"
            placeholder="Class name"
            value={form.class_name}
            onChange={(event) => setForm({ ...form, class_name: event.target.value })}
          />
          <button className="button" type="submit">
            Create class
          </button>
        </form>
        {status && <p className="notice">{status}</p>}
        <div className="card-grid">
          {classes.map((item) => (
            <a key={item.id} className="card class-card" href={`/classes/${item.id}`}>
              <div className="class-card-head">
                <h3 className="class-card-title">{item.class_name}</h3>
                <span className="class-card-pill">Open</span>
              </div>
              <p className="class-card-sub">Tap to manage students and attendance.</p>
            </a>
          ))}
        </div>
      </main>
    </AuthGate>
  );
}

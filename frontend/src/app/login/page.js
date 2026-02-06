"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { getToken } from "../../api/client";

export default function LoginPage() {
  const router = useRouter();

  useEffect(() => {
    if (getToken()) {
      router.replace("/classes");
      return;
    }
    localStorage.setItem("token", "test-token");
    router.replace("/classes");
  }, [router]);

  return (
    <main className="surface fade-in">
      <h1>Login disabled</h1>
      <p className="hero-subtitle">Redirecting to classes...</p>
    </main>
  );
}

"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { getToken } from "../api/client";

export default function HomePage() {
  const router = useRouter();

  useEffect(() => {
    if (!getToken()) {
      router.replace("/login");
      return;
    }
    router.replace("/classes");
  }, [router]);

  return null;
}

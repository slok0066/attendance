"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function AttendanceLanding() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/classes");
  }, [router]);

  return null;
}

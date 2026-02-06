"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { getToken } from "../api/client";

export default function Header() {
  const [hasToken, setHasToken] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    setHasToken(Boolean(getToken()));
  }, [pathname]);

  return (
    <header className="page-header">
      <div className="brand">Smart Attendance</div>
      <nav className="nav-links">
        {hasToken ? (
          <>
            <a href="/classes">Classes</a>
          </>
        ) : (
          <a href="/login">Login</a>
        )}
      </nav>
    </header>
  );
}

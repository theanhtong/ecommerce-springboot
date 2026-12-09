"use client";

import { Suspense, useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

function Watcher() {
  const pathname = usePathname();
  const fromHistory = useRef(false);

  useEffect(() => {
    const onPop = () => {
      fromHistory.current = true;
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  useEffect(() => {
    if (fromHistory.current) {
      fromHistory.current = false;
      return;
    }
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [pathname]);

  return null;
}

export function ScrollToTop() {
  return (
    <Suspense>
      <Watcher />
    </Suspense>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Refresca la página para que el QR cambie con el período. */
export default function Refresco() {
  const router = useRouter();

  useEffect(() => {
    const reloj = setInterval(() => router.refresh(), 5000);
    return () => clearInterval(reloj);
  }, [router]);

  return null;
}

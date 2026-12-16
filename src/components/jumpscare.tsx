"use client";

import { useEffect, useRef, useState } from "react";

// Opt-in (off by default, toggled in "settingsings"): every minute, a 20% chance the picture
// fills the screen with the button-opening jingle.
export function Jumpscare() {
  const [show, setShow] = useState(false);
  const hide = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const tick = setInterval(() => {
      if (localStorage.getItem("jumpscares") !== "on") return;
      if (Math.random() >= 0.2) return;
      new Audio("/jingle.mp3").play().catch(() => {});
      setShow(true);
      if (hide.current) clearTimeout(hide.current);
      hide.current = setTimeout(() => setShow(false), 2500);
    }, 60_000);
    return () => {
      clearInterval(tick);
      if (hide.current) clearTimeout(hide.current);
    };
  }, []);

  if (!show) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/settings-pic.webp"
      alt=""
      onClick={() => setShow(false)}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 300,
        width: "100vw",
        height: "100vh",
        objectFit: "cover",
        background: "#000",
      }}
    />
  );
}

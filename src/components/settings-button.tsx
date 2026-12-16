"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

const GRAY = "#c8c8c8";

export function SettingsButton() {
  const [open, setOpen] = useState(false);
  const [music, setMusic] = useState(true);
  const [scares, setScares] = useState(false); // off by default

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setMusic(localStorage.getItem("music") !== "off");
          setScares(localStorage.getItem("jumpscares") === "on");
          setOpen(true);
        }}
        aria-label="settingsings"
        style={{
          display: "block",
          width: 40,
          height: 40,
          padding: 0,
          border: 0,
          cursor: "pointer",
          background: GRAY,
          WebkitMask: "url(/settings-gear.png) center / contain no-repeat",
          mask: "url(/settings-gear.png) center / contain no-repeat",
        }}
      />
      {open &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="settingsings"
            style={{
              position: "fixed",
              inset: 0,
              zIndex: 200,
              background: "#000",
              color: "#fff",
              display: "flex",
              justifyContent: "center",
              alignItems: "flex-start",
            }}
          >
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close settingsings"
              style={{ position: "absolute", top: 12, right: 16, fontSize: 28, cursor: "pointer", color: "inherit", background: "none", border: 0 }}
            >
              ✕
            </button>
            <h2 className="font-display" style={{ fontSize: "2.4rem", margin: 0, paddingTop: 14 }}>
              settingsings
            </h2>
            <button
              type="button"
              role="switch"
              aria-checked={music}
              onClick={() => {
                const next = !music;
                localStorage.setItem("music", next ? "on" : "off");
                setMusic(next);
              }}
              className="font-display"
              style={{
                position: "absolute",
                top: 110,
                left: "50%",
                transform: "translateX(-50%)",
                fontSize: "1.5rem",
                cursor: "pointer",
                color: music ? "#fff" : "#777",
                background: "none",
                border: "2px solid currentColor",
                borderRadius: 999,
                padding: "0.3rem 1.2rem",
              }}
            >
              music: {music ? "on" : "off"}
            </button>
            <button
              type="button"
              role="switch"
              aria-checked={scares}
              onClick={() => {
                const next = !scares;
                localStorage.setItem("jumpscares", next ? "on" : "off");
                setScares(next);
              }}
              className="font-display"
              style={{
                position: "absolute",
                top: 175,
                left: "50%",
                transform: "translateX(-50%)",
                fontSize: "1.5rem",
                cursor: "pointer",
                color: scares ? "#fff" : "#777",
                background: "none",
                border: "2px solid currentColor",
                borderRadius: 999,
                padding: "0.3rem 1.2rem",
              }}
            >
              jumpscares: {scares ? "on" : "off"}
            </button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/settings-pic.webp"
              alt=""
              style={{
                position: "absolute",
                top: 12,
                left: 16,
                // fills the space between the left edge and the "settingsings" heading
                width: "max(90px, calc(50vw - 170px))",
                maxHeight: "calc(100vh - 24px)",
                objectFit: "contain",
                objectPosition: "top left",
                height: "auto",
              }}
            />
          </div>,
          document.body,
        )}
    </>
  );
}

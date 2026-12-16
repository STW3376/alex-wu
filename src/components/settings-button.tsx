"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { TRACKS } from "@/components/site-music";

const GRAY = "#c8c8c8";

export function SettingsButton() {
  const [open, setOpen] = useState(false);
  const [music, setMusic] = useState(true);
  const [track, setTrack] = useState(0);
  const [scares, setScares] = useState(false); // off by default

  // v < 0 turns the music off; otherwise turn it on and play track v
  const pickMusic = (v: number) => {
    if (v < 0) {
      localStorage.setItem("music", "off");
      setMusic(false);
    } else {
      localStorage.setItem("music", "on");
      localStorage.setItem("musicTrack", String(v));
      setMusic(true);
      setTrack(v);
    }
    window.dispatchEvent(new Event("music-setting"));
  };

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
          setTrack(Number(localStorage.getItem("musicTrack")) || 0);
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
              aria-checked={scares}
              onClick={() => {
                const next = !scares;
                localStorage.setItem("jumpscares", next ? "on" : "off");
                setScares(next);
              }}
              className="font-display"
              style={{
                position: "absolute",
                top: 110,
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
            <div
              style={{
                position: "absolute",
                top: 175,
                left: "50%",
                transform: "translateX(-50%)",
                display: "flex",
                alignItems: "center",
                gap: 10,
                maxWidth: "94vw",
              }}
            >
              <label htmlFor="music-select" className="font-display" style={{ fontSize: "1.5rem" }}>
                music:
              </label>
              <select
                id="music-select"
                value={music ? track : -1}
                onChange={(e) => pickMusic(Number(e.target.value))}
                className="font-display"
                style={{
                  maxWidth: "min(60vw, 22rem)",
                  fontSize: "1.2rem",
                  cursor: "pointer",
                  color: "#fff",
                  background: "#000",
                  border: "2px solid #fff",
                  borderRadius: 12,
                  padding: "0.3rem 0.8rem",
                }}
              >
                <option value={-1}>off</option>
                {TRACKS.map((t, i) => (
                  <option key={t.id} value={i}>
                    {t.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => {
                  // a different song than the one now playing
                  const others = TRACKS.map((_, i) => i).filter((i) => !music || i !== track);
                  pickMusic(others[Math.floor(Math.random() * others.length)]);
                }}
                className="font-display"
                style={{
                  fontSize: "1.2rem",
                  cursor: "pointer",
                  color: "#fff",
                  background: "none",
                  border: "2px solid #fff",
                  borderRadius: 999,
                  padding: "0.3rem 1rem",
                }}
              >
                random
              </button>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/settings-pic.webp"
              alt=""
              style={{
                position: "absolute",
                bottom: 0,
                left: "50%",
                transform: "translateX(-50%)",
                // sits along the bottom, below the controls
                maxHeight: "calc(100vh - 300px)",
                maxWidth: "90vw",
                width: "auto",
                height: "auto",
                objectFit: "contain",
              }}
            />
          </div>,
          document.body,
        )}
    </>
  );
}

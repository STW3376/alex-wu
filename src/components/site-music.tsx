"use client";

import { useEffect, useState } from "react";

// The tracks you can pick in settingsings (the first is the default).
export const TRACKS = [
  { id: "ymNgfwgh1TU", name: "Field of Hopes and Dreams" },
  { id: "uivFFnCI8tM", name: "BIG SHOT" },
  { id: "1TtdC745UDg", name: "Flower Man" },
  { id: "wrS0Rz-1RZs", name: "Winners by King Fear" },
];

// Default background music for the whole site. Browsers won't play sound before the visitor
// has interacted with the page, so it starts on their first click or key press. It follows the
// "music" switch in settingsings, and steps aside while the chaos board / Roaring Knight (which
// have their own audio) are open.
export function SiteMusic() {
  const [started, setStarted] = useState(false);
  const [enabled, setEnabled] = useState(true);
  const [busy, setBusy] = useState(false);
  const [track, setTrack] = useState(0);

  useEffect(() => {
    const start = () => setStarted(true);
    const readSetting = () => {
      setEnabled(localStorage.getItem("music") !== "off");
      const t = Number(localStorage.getItem("musicTrack"));
      setTrack(Number.isInteger(t) && t >= 0 && t < TRACKS.length ? t : 0);
    };
    const onBusy = (e: Event) => setBusy(Boolean((e as CustomEvent<boolean>).detail));
    readSetting();
    window.addEventListener("pointerdown", start, { once: true });
    window.addEventListener("keydown", start, { once: true });
    window.addEventListener("music-setting", readSetting);
    window.addEventListener("overlay-audio", onBusy);
    return () => {
      window.removeEventListener("pointerdown", start);
      window.removeEventListener("keydown", start);
      window.removeEventListener("music-setting", readSetting);
      window.removeEventListener("overlay-audio", onBusy);
    };
  }, []);

  if (!started || !enabled || busy) return null;
  const video = TRACKS[track].id;
  return (
    <iframe
      key={video}
      src={`https://www.youtube.com/embed/${video}?autoplay=1&loop=1&playlist=${video}`}
      title="Site music"
      allow="autoplay"
      tabIndex={-1}
      aria-hidden="true"
      style={{ position: "fixed", width: 200, height: 200, left: -9999, top: 0, border: 0, pointerEvents: "none" }}
    />
  );
}

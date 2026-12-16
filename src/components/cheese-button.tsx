"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

// The game is served from this site (public/roaring-knight) so we can press its BEGIN key for the player.
const GAME_URL = "/roaring-knight/index.html";

export function CheeseButton() {
  const [open, setOpen] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [heart, setHeart] = useState(false);
  const [video, setVideo] = useState(false);
  const [cut, setCut] = useState(false);
  const jingle = useRef<HTMLAudioElement | null>(null);
  const frame = useRef<HTMLIFrameElement | null>(null);
  const [spot, setSpot] = useState({ x: 0, y: 0, size: 10 });

  // The whole screen goes black first, then the game fades in.
  // tell the site music to step aside while this overlay (which has its own audio) is open
  useEffect(() => {
    window.dispatchEvent(new CustomEvent("overlay-audio", { detail: open }));
    return () => {
      window.dispatchEvent(new CustomEvent("overlay-audio", { detail: false }));
    };
  }, [open]);

  useEffect(() => {
    if (!open) {
      setRevealed(false);
      setHeart(false);
      setVideo(false);
      setCut(false);
      return;
    }
    // black + crack while the jingle plays in full; then the heart and the
    // Gaster sound play in full; then the game fades in.
    let heartShown = false;
    const showHeart = () => {
      if (heartShown) return;
      heartShown = true;
      setHeart(true);
      const gaster = new Audio("/gaster-go.mp3");
      // when the Gaster sound ends, the video plays (with sound); the game follows it
      gaster.addEventListener("ended", () => setVideo(true));
      gaster.play().catch(() => setVideo(true));
    };
    const j = jingle.current;
    j?.addEventListener("ended", showHeart);
    // fallbacks in case the browser blocks or never finishes the audio
    const t1 = setTimeout(showHeart, 4000);
    return () => {
      j?.removeEventListener("ended", showHeart);
      clearTimeout(t1);
    };
  }, [open]);

  // Skip the title screen: once the slash video is over, press Z (BEGIN) in the game for the player.
  useEffect(() => {
    if (!revealed) return;
    const win = frame.current?.contentWindow;
    const target = win?.document.getElementById("screen") ?? win?.document;
    if (!win || !target) return;
    const key = (type: string) =>
      target.dispatchEvent(
        new (win as Window & typeof globalThis).KeyboardEvent(type, { key: "z", code: "KeyZ", keyCode: 90, which: 90, bubbles: true }),
      );
    key("keydown");
    const up = setTimeout(() => key("keyup"), 100);
    return () => clearTimeout(up);
  }, [revealed]);

  useEffect(() => {
    if (!open) return;
    // The game closes the overlay by posting { type: "roaring-knight:end" }
    // when the player wins or dies.
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin) return;
      if (e.data?.type === "roaring-knight:end") setOpen(false);
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [open]);

  return (
    <>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 6,
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/wave.gif"
          alt="A smiley face waving hello"
          style={{
            display: "block",
            pointerEvents: "none",
            aspectRatio: "220 / 177",
            height: "min(calc(100cqh - 20px), calc(100cqw * 177 / 220))",
            width: "auto",
          }}
        />
        <button
          type="button"
          aria-label="Open Roaring Knight"
          onClick={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            setSpot({ x: r.left + r.width / 2, y: r.top + r.height / 2, size: r.width });
            jingle.current = new Audio("/jingle.mp3");
            jingle.current.play().catch(() => {});
            setOpen(true);
          }}
          style={{
            width: 8,
            height: 8,
            borderRadius: "50%",
            background: "#e11d1d",
            border: "1px solid #7a0b0b",
            padding: 0,
            cursor: "pointer",
          }}
        />
      </div>
      {open &&
        createPortal(
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Roaring Knight"
          style={{ position: "fixed", inset: 0, zIndex: 100, background: "#000" }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/crack.png"
            alt=""
            style={{
              position: "absolute",
              left: spot.x,
              top: spot.y,
              width: 220,
              height: "auto",
              // the crack's starburst center is at 48% / 48% of the cropped image
              transform: "translate(-48.2%, -48.2%)",
              opacity: heart ? 0 : 1,
              pointerEvents: "none",
            }}
          />
          {video && !revealed && (
            <video
              src="/start.mp4"
              autoPlay
              playsInline
              onPlaying={() =>
                setTimeout(() => {
                  setCut(true);
                  new Audio("/soul-shatter.mp3").play().catch(() => {});
                }, 120)
              }
              onEnded={() => setRevealed(true)}
              onError={() => setRevealed(true)}
              style={{
                position: "absolute",
                inset: 0,
                width: "100%",
                height: "100%",
                objectFit: "contain",
                background: "#000",
              }}
            />
          )}
          {heart && (
            <div
              style={{
                position: "absolute",
                left: spot.x,
                top: spot.y,
                width: spot.size * 6,
                height: spot.size * 6,
                transform: "translate(-50%, -50%)",
                opacity: revealed ? 0 : 1,
                transition: revealed ? "opacity 600ms ease" : "none",
                pointerEvents: "none",
              }}
            >
              {/* the Knight's slash runs ~29° off vertical through the heart's center */}
              {[
                { clip: "polygon(0 0, 22.7% 0, 77.3% 100%, 0 100%)", move: "translate(-9px, 5px) rotate(-6deg)" },
                { clip: "polygon(22.7% 0, 100% 0, 100% 100%, 77.3% 100%)", move: "translate(9px, -5px) rotate(6deg)" },
              ].map((half, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={i}
                  src="/heart.png"
                  alt=""
                  style={{
                    position: "absolute",
                    inset: 0,
                    width: "100%",
                    height: "100%",
                    imageRendering: "pixelated",
                    clipPath: half.clip,
                    transform: cut ? half.move : "none",
                    transition: "transform 500ms cubic-bezier(0.2, 0.8, 0.3, 1)",
                  }}
                />
              ))}
            </div>
          )}
          <iframe
            ref={frame}
            src={GAME_URL}
            title="Roaring Knight"
            allow="fullscreen; autoplay; gamepad"
            style={{
              width: "100%",
              height: "100%",
              border: 0,
              display: "block",
              opacity: revealed ? 1 : 0,
              transition: "opacity 600ms ease",
            }}
          />
        </div>
      , document.body)}
    </>
  );
}

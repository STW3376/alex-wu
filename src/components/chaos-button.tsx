"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { upload } from "@vercel/blob/client";

type Item = { id: number; src: string; x: number; y: number; w: number };

export function ChaosButton() {
  const [open, setOpen] = useState(false);
  const [music, setMusic] = useState(true); // set from the "settingsings" toggle; on by default
  const [items, setItems] = useState<Item[]>([]);
  const [selected, setSelected] = useState<number[]>([]);
  const [box, setBox] = useState<{ x1: number; y1: number; x2: number; y2: number } | null>(null);
  const [over, setOver] = useState(false);
  const nextId = useRef(0);
  const urls = useRef<string[]>([]);
  const els = useRef(new Map<number, HTMLDivElement>());
  const selRef = useRef<number[]>([]);
  const loaded = useRef(false);
  const hostedSrcs = useRef(new Set<string>());
  const [admin, setAdmin] = useState(false);
  const [blobReady, setBlobReady] = useState(false);
  const [status, setStatus] = useState("");

  // The published board is the starting point for everyone; positions are stored as
  // fractions of the screen so it fits any window.
  // tell the site music to step aside while this overlay (which has its own audio) is open
  useEffect(() => {
    window.dispatchEvent(new CustomEvent("overlay-audio", { detail: open }));
    return () => {
      window.dispatchEvent(new CustomEvent("overlay-audio", { detail: false }));
    };
  }, [open]);

  useEffect(() => {
    if (!open || loaded.current) return;
    loaded.current = true;
    fetch("/api/chaos")
      .then((r) => r.json())
      .then((d: { items: { src: string; x: number; y: number; w: number }[]; admin: boolean; blobReady: boolean }) => {
        setAdmin(d.admin);
        setBlobReady(d.blobReady);
        d.items.forEach((i) => hostedSrcs.current.add(i.src));
        const published = d.items.map((i) => ({
          id: nextId.current++,
          src: i.src,
          x: i.x * window.innerWidth,
          y: i.y * window.innerHeight,
          w: i.w * window.innerWidth,
        }));
        // keep anything already dropped while this was loading
        setItems((prev) => [...published, ...prev]);
      })
      .catch(() => {
        loaded.current = false;
      });
  }, [open]);

  const postFile = async (file: File) => {
    const form = new FormData();
    form.append("file", file);
    const r = await fetch("/api/admin/chaos-upload", { method: "POST", body: form });
    if (!r.ok) throw new Error("upload failed");
    return ((await r.json()) as { src: string }).src;
  };

  // admin only (the server checks too): upload every image, then save the layout
  const publish = async () => {
    setStatus("publishing…");
    try {
      const hosted: Item[] = [];
      for (const it of items) {
        let src = it.src;
        if (src.startsWith("blob:")) {
          const blob = await (await fetch(src)).blob();
          const file = new File([blob], `chaos.${blob.type.split("/")[1] || "img"}`, { type: blob.type });
          if (blobReady) {
            try {
              src = (await upload(`chaos/${file.name}`, file, { access: "public", handleUploadUrl: "/api/admin/upload" })).url;
            } catch {
              src = await postFile(file);
            }
          } else {
            src = await postFile(file);
          }
        } else if (/^https?:/.test(src) && !hostedSrcs.current.has(src)) {
          // dragged in from another site: keep our own copy so it can't vanish
          const r = await fetch("/api/admin/chaos-upload", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ url: src }),
          });
          if (r.ok) src = ((await r.json()) as { src: string }).src;
        }
        hostedSrcs.current.add(src);
        hosted.push({ ...it, src });
      }
      const res = await fetch("/api/admin/chaos", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          items: hosted.map((i) => ({
            src: i.src,
            x: i.x / window.innerWidth,
            y: i.y / window.innerHeight,
            w: i.w / window.innerWidth,
          })),
        }),
      });
      if (!res.ok) throw new Error("save failed");
      setItems(hosted);
      setStatus("published ✓");
    } catch {
      setStatus("publish failed");
    }
    setTimeout(() => setStatus(""), 3000);
  };

  const select = (ids: number[]) => {
    selRef.current = ids;
    setSelected(ids);
  };

  const removeSelected = () => {
    const gone = new Set(selRef.current);
    setItems((prev) => prev.filter((i) => !gone.has(i.id)));
    select([]);
  };

  const duplicateSelected = () => {
    const ids = new Set(selRef.current);
    if (!ids.size) return;
    const copies = items
      .filter((i) => ids.has(i.id))
      .map((i) => ({ ...i, id: nextId.current++, x: i.x + 30, y: i.y + 30 }));
    setItems([...items, ...copies]);
    select(copies.map((c) => c.id));
  };

  useEffect(() => {
    const list = urls.current;
    return () => list.forEach((u) => URL.revokeObjectURL(u));
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
      else if (e.key === "Delete" || e.key === "Backspace") removeSelected();
      else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "d") {
        e.preventDefault();
        duplicateSelected();
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "a") {
        e.preventDefault();
        select(items.map((i) => i.id));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const addFiles = (files: FileList | File[], x: number, y: number) => {
    const added: Item[] = [];
    Array.from(files).forEach((f, i) => {
      if (!f.type.startsWith("image/")) return;
      const src = URL.createObjectURL(f);
      urls.current.push(src);
      added.push({ id: nextId.current++, src, x: x + i * 24, y: y + i * 24, w: 220 });
    });
    if (added.length) setItems((prev) => [...prev, ...added]);
  };

  const addUrl = (src: string, x: number, y: number) =>
    setItems((prev) => [...prev, { id: nextId.current++, src, x, y, w: 220 }]);

  const startItemDrag = (e: React.PointerEvent, id: number) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.shiftKey) {
      select(selRef.current.includes(id) ? selRef.current.filter((i) => i !== id) : [...selRef.current, id]);
    } else if (!selRef.current.includes(id)) {
      select([id]);
    }
    const moving = new Set(selRef.current);
    const start = { x: e.clientX, y: e.clientY };
    const origin = new Map(items.filter((i) => moving.has(i.id)).map((i) => [i.id, { x: i.x, y: i.y }]));
    const move = (ev: PointerEvent) =>
      setItems((prev) =>
        prev.map((i) => {
          const o = origin.get(i.id);
          return o ? { ...i, x: o.x + ev.clientX - start.x, y: o.y + ev.clientY - start.y } : i;
        }),
      );
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  // dragging on empty space draws a selection box; a plain click there deselects
  const startMarquee = (e: React.PointerEvent) => {
    if (e.target !== e.currentTarget) return;
    const base = e.shiftKey ? selRef.current : [];
    if (!e.shiftKey) select([]);
    const x1 = e.clientX;
    const y1 = e.clientY;
    const move = (ev: PointerEvent) => {
      const r = { x1, y1, x2: ev.clientX, y2: ev.clientY };
      setBox(r);
      const l = Math.min(r.x1, r.x2), rt = Math.max(r.x1, r.x2);
      const t = Math.min(r.y1, r.y2), bt = Math.max(r.y1, r.y2);
      const hit: number[] = [];
      els.current.forEach((el, id) => {
        const b = el.getBoundingClientRect();
        if (b.left < rt && b.right > l && b.top < bt && b.bottom > t) hit.push(id);
      });
      select([...new Set([...base, ...hit])]);
    };
    const up = () => {
      setBox(null);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setMusic(localStorage.getItem("music") !== "off");
          setOpen(true);
        }}
        className="font-display"
        style={{
          cursor: "pointer",
          padding: "0.4rem 1.1rem",
          fontSize: "1.4rem",
          border: "2.6px solid currentColor",
          borderRadius: "999px",
          background: "color-mix(in srgb, var(--paper) 72%, white)",
          color: "var(--ink)",
        }}
      >
        chaos
      </button>
      {open &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Chaos"
            onPointerDown={startMarquee}
            onDragOver={(e) => {
              e.preventDefault();
              setOver(true);
            }}
            onDragLeave={() => setOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setOver(false);
              const x = e.clientX - 110;
              const y = e.clientY - 110;
              if (e.dataTransfer.files.length) {
                addFiles(e.dataTransfer.files, x, y);
                return;
              }
              // dragged from another tab: the browser hands over a URL / HTML, not a file
              const html = e.dataTransfer.getData("text/html");
              const fromHtml = html
                ? new DOMParser().parseFromString(html, "text/html").querySelector("img")?.src
                : "";
              const url =
                fromHtml ||
                e.dataTransfer.getData("text/uri-list").split("\n").find((l) => l && !l.startsWith("#")) ||
                e.dataTransfer.getData("text/plain").trim();
              if (/^(https?:|data:image\/|blob:)/.test(url ?? "")) addUrl(url, x, y);
            }}
            style={{
              position: "fixed",
              inset: 0,
              zIndex: 100,
              overflow: "hidden",
              background: "#000",
              color: over ? "#ffd84a" : "#f4efe2",
              userSelect: "none",
            }}
          >
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close chaos"
              style={{ position: "absolute", top: 12, right: 16, zIndex: 2, fontSize: 28, cursor: "pointer", color: "inherit", background: "none", border: 0 }}
            >
              ✕
            </button>
            {music && (
              <>
            {/* audio only: invisible players; they start on open, loop, and stop when the board closes */}
            {["GWf9_qSrnOM", "Z01Tsgwe2dQ", "y0Yc_Y0UEWE"].map((v) => (
              <iframe
                key={v}
                src={`https://www.youtube.com/embed/${v}?autoplay=1&loop=1&playlist=${v}`}
                title="Chaos music"
                allow="autoplay"
                tabIndex={-1}
                aria-hidden="true"
                style={{ position: "absolute", width: 200, height: 200, left: -9999, top: 0, border: 0, pointerEvents: "none" }}
              />
            ))}
            <audio src="/chaos.mp3" autoPlay loop />
              </>
            )}
            {items.length === 0 && (
              <p className="font-display" style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", fontSize: "2rem", pointerEvents: "none", margin: 0 }}>
                drop images or gifs here
              </p>
            )}
            {items.map((it) => {
              const sel = selected.includes(it.id);
              return (
                <div
                  key={it.id}
                  ref={(el) => {
                    if (el) els.current.set(it.id, el);
                    else els.current.delete(it.id);
                  }}
                  onPointerDown={(e) => startItemDrag(e, it.id)}
                  style={{
                    position: "absolute",
                    left: it.x,
                    top: it.y,
                    width: it.w,
                    cursor: "grab",
                    touchAction: "none",
                    outline: sel ? "2px dashed #ffd84a" : "none",
                  }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={it.src} alt="" draggable={false} style={{ display: "block", width: "100%", height: "auto" }} />
                  {sel && (
                    <button
                      type="button"
                      aria-label="Delete image"
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={removeSelected}
                      style={{
                        position: "absolute",
                        top: -10,
                        right: -10,
                        width: 24,
                        height: 24,
                        borderRadius: "50%",
                        border: "1px solid #000",
                        background: "#e11d1d",
                        color: "#fff",
                        fontSize: 14,
                        lineHeight: 1,
                        cursor: "pointer",
                      }}
                    >
                      ✕
                    </button>
                  )}
                </div>
              );
            })}
            {admin && (
              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={publish}
                disabled={status === "publishing…"}
                className="font-display"
                style={{
                  position: "absolute",
                  top: 12,
                  left: 16,
                  zIndex: 2,
                  padding: "0.3rem 1rem",
                  fontSize: "1.2rem",
                  cursor: "pointer",
                  borderRadius: 999,
                  border: "2px solid #7CFC8A",
                  background: "#000",
                  color: "#7CFC8A",
                }}
              >
                {status || "publish for everyone"}
              </button>
            )}
            {selected.length > 0 && (
              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={duplicateSelected}
                className="font-display"
                style={{
                  position: "absolute",
                  top: 12,
                  left: "50%",
                  transform: "translateX(-50%)",
                  zIndex: 2,
                  padding: "0.3rem 1rem",
                  fontSize: "1.2rem",
                  cursor: "pointer",
                  borderRadius: 999,
                  border: "2px solid #ffd84a",
                  background: "#000",
                  color: "#ffd84a",
                }}
              >
                duplicate{selected.length > 1 ? ` (${selected.length})` : ""}
              </button>
            )}
            {box && (
              <div
                style={{
                  position: "absolute",
                  left: Math.min(box.x1, box.x2),
                  top: Math.min(box.y1, box.y2),
                  width: Math.abs(box.x2 - box.x1),
                  height: Math.abs(box.y2 - box.y1),
                  border: "1px solid #ffd84a",
                  background: "rgba(255,216,74,0.12)",
                  pointerEvents: "none",
                }}
              />
            )}
          </div>,
          document.body,
        )}
    </>
  );
}

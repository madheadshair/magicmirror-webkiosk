"use client";
import { useEffect, useRef, useState } from "react";
import useFaceMesh, { type FaceResult } from "@/modules/landmarks/useFaceMesh";
import { NOSE_TIP, TEMPLE_LEFT, TEMPLE_RIGHT } from "@/modules/landmarks/indices";
import PatchRenderer from "@/modules/patch/PatchRenderer";
import { computeTransform } from "@/modules/fitter/computeTransform";

type XY = { x: number; y: number };
type T = { x: number; y: number; scale: number; rotation: number };
type Offset = { dx: number; dy: number; s: number; r: number } | null;

export default function MirrorOverlay() {
  // Layout sizing (16:9 responsive)
  const hostRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);

  const [canvasW, setCanvasW] = useState(960);
  const [canvasH, setCanvasH] = useState(540);

  // State/UI
  const [videoEl, setVideoEl] = useState<HTMLVideoElement | null>(null);
  const [status, setStatus] = useState<"idle" | "active" | "waiting">("waiting");
  const [debug, setDebug] = useState(true);
  const debugRef = useRef(debug);
  useEffect(() => { debugRef.current = debug; }, [debug]);

  const [opacity, setOpacity] = useState(0.95);

  // Patch selection & editing
  const [patchSrc, setPatchSrc] = useState<string | null>(null);
  const objectUrlRef = useRef<string | null>(null);
  const [editing, setEditing] = useState(false);

  // We keep a *relative* offset so the patch follows head motion
  const [offset, setOffset] = useState<Offset>(null);

  // Face mesh
  const lmRef = useRef<FaceResult | null>(null);
  const { data } = useFaceMesh(videoEl);
  useEffect(() => { lmRef.current = data ?? null; }, [data]);

  // Observe container width and keep 16:9
  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      const w = el.clientWidth || 960;
      const h = Math.round((w * 9) / 16);
      setCanvasW(w);
      setCanvasH(h);
      const c = canvasRef.current;
      if (c) { c.width = w; c.height = h; }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Cover-crop parameters shared between video draw and landmark mapping
  const cropRef = useRef({ sx: 0, sy: 0, sw: 1, sh: 1, vw: 1, vh: 1, cw: 1, ch: 1 });

  // Convert normalized landmark (0..1) to canvas px accounting for crop+mirror
  function toCanvasPx(p: XY) {
    const { sx, sy, sw, sh, vw, vh, cw, ch } = cropRef.current;
    const vx = p.x * vw;
    const vy = p.y * vh;
    // position inside the cropped box
    const cx = (vx - sx) * (cw / sw);
    const cy = (vy - sy) * (ch / sh);
    // mirror horizontally
    return { x: cw - cx, y: cy };
  }

  function beginLoop() {
    const video = videoRef.current!;
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;

    if (rafRef.current) cancelAnimationFrame(rafRef.current);

    const draw = () => {
      if (!video.videoWidth || !video.videoHeight) {
        rafRef.current = requestAnimationFrame(draw);
        return;
      }
      setStatus("active");

      // 1) Draw camera as "cover" into the canvas, mirrored
      const vw = video.videoWidth;
      const vh = video.videoHeight;
      const cw = canvas.width;
      const ch = canvas.height;
      cropRef.current.vw = vw;
      cropRef.current.vh = vh;
      cropRef.current.cw = cw;
      cropRef.current.ch = ch;

      // compute cover rect for source video
      const videoAR = vw / vh;
      const canvasAR = cw / ch;
      let sx = 0, sy = 0, sw = vw, sh = vh;
      if (videoAR > canvasAR) {
        const targetW = vh * canvasAR;
        sx = (vw - targetW) / 2;
        sw = targetW;
      } else {
        const targetH = vw / canvasAR;
        sy = (vh - targetH) / 2;
        sh = targetH;
      }
      cropRef.current.sx = sx;
      cropRef.current.sy = sy;
      cropRef.current.sw = sw;
      cropRef.current.sh = sh;

      // clear & mirror draw
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, cw, ch);
      ctx.translate(cw, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(video, sx, sy, sw, sh, 0, 0, cw, ch);
      ctx.setTransform(1, 0, 0, 1, 0, 0);

      // 2) Landmarks → transform
      const res = lmRef.current;
      let autoT: T | null = null;

      if (res?.multiFaceLandmarks?.length) {
        const lms = res.multiFaceLandmarks[0];
        const L = lms[TEMPLE_LEFT];
        const R = lms[TEMPLE_RIGHT];
        const P10 = lms[10];
        const nose = lms[NOSE_TIP] ?? lms[4] ?? lms[6] ?? lms[168];

        // Debug points
        if (debugRef.current && lms?.length) {
          ctx.save();
          for (let i = 0; i < lms.length; i += 4) {
            const q = toCanvasPx(lms[i] as XY);
            ctx.beginPath();
            ctx.fillStyle = "#00E1FF";
            ctx.arc(q.x, q.y, 3, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.fillStyle = "#00E1FF";
          ctx.strokeStyle = "#000";
          ctx.lineWidth = 3;
          ctx.font = "12px system-ui,-apple-system,Segoe UI,Roboto";
          [10, 33, 263, 127, 356].forEach((idx) => {
            const p = lms[idx];
            if (!p) return;
            const q = toCanvasPx(p as XY);
            ctx.strokeText(String(idx), q.x + 6, q.y - 6);
            ctx.fillText(String(idx), q.x + 6, q.y - 6);
          });
          ctx.restore();
        }

        if (L && R) {
          const Lp = toCanvasPx(L as XY);
          const Rp = toCanvasPx(R as XY);
          const forehead = P10 ? toCanvasPx(P10 as XY) : { x: (Lp.x + Rp.x) / 2, y: (Lp.y + Rp.y) / 2 - 40 };

          // Raise the temple line a bit toward forehead
          const t = 0.62;
          const lerp = (a: XY, b: XY, k: number): XY => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k });
          const Lh = lerp(Lp, forehead, t);
          const Rh = lerp(Rp, forehead, t);

          if (debugRef.current) {
            ctx.save();
            ctx.strokeStyle = "#FF00FF";
            ctx.lineWidth = 6;
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.moveTo(Lh.x, Lh.y);
            ctx.lineTo(Rh.x, Rh.y);
            ctx.stroke();
            ctx.restore();
          }

          const base =
            computeTransform({
              landmarks: lms as any[],
              canvasWidth: cw,
              canvasHeight: ch,
              foreheadLift: 0.18,
            }) || { x: forehead.x, y: forehead.y, scale: 1, rotation: 0 };

          // Crosshair slightly above P10
          const dist = Math.hypot(Rh.x - Lh.x, Rh.y - Lh.y);
          const cross = { x: forehead.x, y: forehead.y - dist * 0.06 };
          if (debugRef.current) {
            ctx.save();
            ctx.strokeStyle = "#fff";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(cross.x - 10, cross.y);
            ctx.lineTo(cross.x + 10, cross.y);
            ctx.moveTo(cross.x, cross.y - 10);
            ctx.lineTo(cross.x, cross.y + 10);
            ctx.stroke();
            ctx.restore();
          }

          // Start patch just below crosshair (baseline auto placement)
          const PATCH_Y_FROM_CROSS = 0.30;
          autoT = {
            x: cross.x,
            y: cross.y + dist * PATCH_Y_FROM_CROSS,
            scale: base.scale * 1.10,
            rotation: base.rotation,
          };

          if (debugRef.current && nose) {
            const q = toCanvasPx(nose as XY);
            ctx.beginPath();
            ctx.fillStyle = "#ff1744";
            ctx.arc(q.x, q.y, 5, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      (window as any).__mhAutoT = autoT;
      rafRef.current = requestAnimationFrame(draw);
    };

    rafRef.current = requestAnimationFrame(draw);
  }

  // Start the draw loop once the video is ready
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;

    const onMeta = () => beginLoop();
    v.addEventListener("loadedmetadata", onMeta);

    const poll = setInterval(() => {
      if (v.videoWidth && v.videoHeight) {
        beginLoop();
        clearInterval(poll);
      }
    }, 120);

    return () => {
      v.removeEventListener("loadedmetadata", onMeta);
      clearInterval(poll);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      (window as any).__mhAutoT = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [videoEl, canvasW, canvasH]);

  // Choose patch & clean object URL
  useEffect(() => {
    return () => {
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    };
  }, []);

  // Compose the final transform = autoT ∘ offset
  const autoT: T =
    (typeof window !== "undefined" ? (window as any).__mhAutoT : null) || {
      x: -9999,
      y: -9999,
      scale: 0.001,
      rotation: 0,
    };

  const renderT: T = offset
    ? {
        x: autoT.x + offset.dx,
        y: autoT.y + offset.dy,
        scale: autoT.scale * offset.s,
        rotation: autoT.rotation + offset.r,
      }
    : autoT;

  function handleChooseFile(file?: File | null) {
    if (!file) return;
    if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    const url = URL.createObjectURL(file);
    objectUrlRef.current = url;
    setPatchSrc(url);
    setEditing(true);
    setOffset(null); // start from auto
  }

  // PatchRenderer sends us *absolute* transform while editing.
  // Convert to relative offset against current autoT so it follows head.
  function handleEditAbsolute(newAbs: T) {
    // avoid divide-by-zero
    const s = autoT.scale !== 0 ? newAbs.scale / autoT.scale : 1;
    setOffset({
      dx: newAbs.x - autoT.x,
      dy: newAbs.y - autoT.y,
      s,
      r: newAbs.rotation - autoT.rotation,
    });
  }

  function resetPosition() {
    setOffset(null);
  }

  function removePatch() {
    setEditing(false);
    setOffset(null);
    setPatchSrc(null);
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
  }

  // Compose (video + patch) and download
  async function handleCapture() {
    const canvas = canvasRef.current;
    const video = videoRef.current;
    if (!canvas || !video) return;

    const { sx, sy, sw, sh } = cropRef.current;
    const cw = canvas.width;
    const ch = canvas.height;

    // Compose into an offscreen canvas
    const out = document.createElement("canvas");
    out.width = cw;
    out.height = ch;
    const ctx = out.getContext("2d")!;

    // 1) Draw mirrored video (matching on-screen draw)
    ctx.save();
    ctx.translate(cw, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, sx, sy, sw, sh, 0, 0, cw, ch);
    ctx.restore();

    // 2) Draw the patch if selected
    if (patchSrc) {
      const img = await new Promise<HTMLImageElement>((res, rej) => {
        const i = new Image();
        i.onload = () => res(i);
        i.onerror = rej;
        i.src = patchSrc;
      });

      const BASE_WIDTH = 400; // same as PatchRenderer baseWidth
      const scaleFactor = (renderT.scale * BASE_WIDTH) / img.width;

      ctx.save();
      ctx.globalAlpha = opacity;
      ctx.translate(renderT.x, renderT.y);
      ctx.rotate(renderT.rotation);
      ctx.scale(scaleFactor, scaleFactor);
      ctx.drawImage(img, -img.width / 2, -img.height / 2);
      ctx.restore();
    }

    // 3) Download PNG
    const url = out.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = url;
    a.download = `madheads-capture-${Date.now()}.png`;
    a.click();
  }

  // Expose capture for Quick Actions (left sidebar)
  useEffect(() => {
    // window.__mh.capture() will always run the current capture with latest state
    (window as any).__mh = (window as any).__mh || {};
    (window as any).__mh.capture = () => handleCapture();

    // Also support a DOM event in case the button dispatches it
    const onCaptureEvent = () => handleCapture();
    window.addEventListener("mh:capture", onCaptureEvent as EventListener);

    return () => {
      if ((window as any).__mh) delete (window as any).__mh.capture;
      window.removeEventListener("mh:capture", onCaptureEvent as EventListener);
    };
  }, []);

  return (
    <div className="w-full" ref={hostRef}>
      {/* Controls */}
      <div className="flex items-center justify-between mb-2">
        <div className="text-xs opacity-70">
          Camera: <span className="font-medium">{status === "active" ? "active" : "starting…"}</span>
          <span className="ml-2 rounded-md border bg-white/80 px-2 py-0.5">
            LM: {data?.multiFaceLandmarks?.length ? "1 face" : "none"}
          </span>
        </div>

        <div className="flex items-center gap-3">
          <label className="text-xs flex items-center gap-1">
            <input type="checkbox" checked={debug} onChange={(e) => setDebug(e.target.checked)} />
            Debug
          </label>

          <label className="text-xs flex items-center gap-2">
            Opacity
            <input
              type="range"
              min={0.4}
              max={1}
              step={0.01}
              value={opacity}
              onChange={(e) => setOpacity(parseFloat(e.target.value))}
            />
          </label>

          <label className="text-xs flex items-center gap-2">
            <span className="whitespace-nowrap">Choose Patch</span>
            <input
              type="file"
              accept="image/png,image/webp,image/svg+xml"
              onChange={(e) => handleChooseFile(e.currentTarget.files?.[0] ?? null)}
            />
          </label>

          <button
            className="text-xs border rounded px-2 py-1"
            onClick={() => setEditing((s) => !s)}
            disabled={!patchSrc}
            title="Toggle manual adjust (drag, wheel = scale, Shift+wheel = rotate)"
          >
            {editing ? "Stop Adjust" : "Adjust"}
          </button>

          <button className="text-xs border rounded px-2 py-1" onClick={resetPosition} disabled={!patchSrc}>
            Reset Pos
          </button>

          <button className="text-xs border rounded px-2 py-1" onClick={removePatch} disabled={!patchSrc}>
            Remove
          </button>

          <button
            className="text-xs border rounded px-2 py-1"
            onClick={handleCapture}
            title="Save current frame with patch"
          >
            Capture Photo
          </button>
        </div>
      </div>

      {/* Hidden video (mirror happens on canvas) */}
      <video
        ref={(el) => {
          videoRef.current = el;
          if (el) setVideoEl(el);
        }}
        autoPlay
        muted
        playsInline
        style={{ display: "none" }}
      />

      {/* Canvas */}
      <div className="relative" style={{ width: "100%", height: `${canvasH}px` }}>
        <canvas
          ref={canvasRef}
          width={canvasW}
          height={canvasH}
          className="absolute inset-0 w-full h-full z-0 pointer-events-none"
        />

        {/* Patch (center-anchored, follows head via offset) */}
        {patchSrc && (
          <PatchRenderer
            src={patchSrc}
            transform={renderT}
            baseWidth={400}
            opacity={opacity}
            visible
            editing={editing}
            onChangeTransform={handleEditAbsolute}
          />
        )}
      </div>
    </div>
  );
}
"use client";

import { useEffect, useRef, useState } from "react";
import useCameraFeed from "./hooks/useCameraFeed";

type Props = {
  width?: number;   // initial canvas width, will auto-resize to fit
  height?: number;  // initial canvas height, will auto-resize to fit
};

export default function MirrorOverlay({ width = 960, height = 540 }: Props) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { start, stop, status, error } = useCameraFeed(videoRef);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  // start/stop camera once mounted
  useEffect(() => {
    if (!mounted) return;
    start({
      video: {
        facingMode: "user",
        width: { ideal: width },
        height: { ideal: height },
      },
      audio: false,
    });
    return () => stop();
  }, [mounted, start, stop, width, height]);

  // draw loop
  useEffect(() => {
    const canvas = canvasRef.current;
    const video = videoRef.current;
    if (!canvas || !video) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;

    function resizeCanvasToContainer() {
      // Match canvas CSS size to its container (card)
      const parent = canvas.parentElement;
      if (!parent) return;

      const rect = parent.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;

      // set internal pixel size for sharpness on HiDPI
      const targetW = Math.max(1, Math.floor(rect.width * dpr));
      const targetH = Math.max(1, Math.floor(rect.height * dpr));

      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
    }

    function draw() {
      resizeCanvasToContainer();

      const vw = video.videoWidth || 0;
      const vh = video.videoHeight || 0;

      if (status === "active" && vw > 0 && vh > 0) {
        // cover-fit scale
        const cw = canvas.width;
        const ch = canvas.height;
        const scale = Math.max(cw / vw, ch / vh);
        const dw = vw * scale;
        const dh = vh * scale;
        const dx = (cw - dw) / 2;
        const dy = (ch - dh) / 2;

        // mirror horizontally
        ctx.save();
        ctx.scale(-1, 1);
        // Because we flipped X, draw starting from negative X
        ctx.drawImage(video, -(dx + dw), dy, dw, dh);
        ctx.restore();

        // overlay frame + crosshair (draw in device pixels)
        ctx.save();
        ctx.strokeStyle = "#1d9ed8";
        ctx.lineWidth = Math.max(2, Math.floor(Math.min(cw, ch) * 0.004));
        ctx.strokeRect(8, 8, cw - 16, ch - 16);
        ctx.beginPath();
        ctx.moveTo(cw / 2 - 20, ch / 2);
        ctx.lineTo(cw / 2 + 20, ch / 2);
        ctx.moveTo(cw / 2, ch / 2 - 20);
        ctx.lineTo(cw / 2, ch / 2 + 20);
        ctx.stroke();
        ctx.restore();
      } else {
        // neutral background while waiting/not active
        ctx.fillStyle = "#f2f2f2";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }

      rafId = requestAnimationFrame(draw);
    }

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [status]);

  return (
    <div className="w-full h-full grid gap-3" style={{ gridTemplateRows: "auto 1fr" }}>
      <div className="text-xs">
        <span className="opacity-70">Camera:</span>{" "}
        <span className={status === "active" ? "text-brand-primary" : "text-red-600"}>
          {status}
        </span>
        {error ? <span className="ml-2 text-red-600">({error})</span> : null}
      </div>

      <div className="relative w-full h-full rounded-xl overflow-hidden border bg-gray-100">
        {/* keep the <video> only for the media stream; never render it */}
        <video ref={videoRef} autoPlay playsInline muted style={{ display: "none" }} />
        {/* Canvas auto-fits the container size via JS, CSS just stretches to the card */}
        <canvas ref={canvasRef} className="w-full h-full block" />
      </div>
    </div>
  );
}
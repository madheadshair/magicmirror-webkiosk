"use client";
import { useEffect, useRef, useState } from "react";

export default function MirrorOverlay({
  width = 960,
  height = 540,
}: {
  width?: number;
  height?: number;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const [state, setState] = useState<"idle" | "blocked" | "active" | "error">("idle");

  async function start(fromClick = false) {
    try {
      const video = videoRef.current!;
      const canvas = canvasRef.current!;
      const ctx = canvas.getContext("2d")!;

      canvas.width = width;
      canvas.height = height;

      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });

      video.srcObject = stream;
      // Wait for metadata so videoWidth/Height are valid
      await new Promise<void>((resolve) => {
        if (video.readyState >= 1) return resolve();
        video.onloadedmetadata = () => resolve();
      });

      // Some browsers still require gesture to play()
      try {
        await video.play();
      } catch {
        // If we didn't click, surface the button
        if (!fromClick) {
          setState("blocked");
          return;
        }
        // If we *did* click and still failed: error.
        setState("error");
        return;
      }

      setState("active");

      const draw = () => {
        // Mirror horizontally
        ctx.save();
        ctx.scale(-1, 1);
        ctx.drawImage(video, -canvas.width, 0, canvas.width, canvas.height);
        ctx.restore();
        rafRef.current = requestAnimationFrame(draw);
      };
      rafRef.current = requestAnimationFrame(draw);
    } catch (e) {
      console.error("Camera start failed:", e);
      setState(fromClick ? "error" : "blocked");
    }
  }

  // Auto-start, and re-try when tab becomes visible again
  useEffect(() => {
    start(false);

    const onVis = () => {
      if (document.visibilityState === "visible" && state !== "active") {
        start(false);
      }
    };
    document.addEventListener("visibilitychange", onVis);

    return () => {
      document.removeEventListener("visibilitychange", onVis);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      const v = videoRef.current;
      const s = v?.srcObject as MediaStream | null;
      s?.getTracks().forEach((t) => t.stop());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="w-full h-full relative">
      <video ref={videoRef} autoPlay muted playsInline style={{ display: "none" }} />
      <canvas id="mirror-canvas" ref={canvasRef} className="w-full h-full block z-10" />

      {state !== "active" && (
        <div className="absolute inset-0 grid place-items-center bg-white/20 backdrop-blur-sm z-20">
          <div className="rounded-xl border bg-white/90 px-4 py-3 text-center">
            <div className="text-sm mb-2">
              {state === "blocked"
                ? "Camera permission/autoplay is blocked for this site."
                : state === "error"
                ? "Camera error. Check permissions or close other apps using the camera."
                : "Preparing camera…"}
            </div>
            <div className="flex justify-center gap-2">
              <button
                onClick={() => start(true)}
                className="rounded-lg border px-3 py-1 text-sm hover:bg-black/5"
              >
                Activate Camera
              </button>
              <a href="." className="rounded-lg border px-3 py-1 text-sm hover:bg-black/5">
                Refresh
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
"use client";
import { useCallback, useRef, useState } from "react";

type Status = "idle" | "active" | "stopped" | "error";

export default function useCameraFeed(videoRef: React.RefObject<HTMLVideoElement>) {
  const streamRef = useRef<MediaStream | null>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string>("");

  const start = useCallback(async (constraints: MediaStreamConstraints) => {
    try {
      setError("");
      setStatus("idle");

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      streamRef.current = stream;

      const video = videoRef.current;
      if (!video) throw new Error("Video element not found");

      // Bind stream to video
      video.srcObject = stream;
      video.muted = true; // autoplay policies
      (video as any).playsInline = true;

      // Wait for metadata so videoWidth/Height are available
      await new Promise<void>((resolve) => {
        if (video.readyState >= 1) return resolve();
        const onMeta = () => {
          video.removeEventListener("loadedmetadata", onMeta);
          resolve();
        };
        video.addEventListener("loadedmetadata", onMeta);
      });

      // Ensure playback actually starts
      await video.play();

      setStatus("active");
    } catch (e: any) {
      console.error(e);
      setStatus("error");
      setError(e?.name || e?.message || "Permission or device error");
    }
  }, [videoRef]);

  const stop = useCallback(() => {
    try {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      if (videoRef.current) {
        videoRef.current.srcObject = null;
      }
      setStatus("stopped");
    } catch (e) {
      // no-op
    }
  }, []);

  return { start, stop, status, error };
}
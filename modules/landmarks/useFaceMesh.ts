"use client";
import { useEffect, useRef, useState } from "react";

// If your editor complains about Results type, you can replace it with 'any'
import type { Results } from "@mediapipe/face_mesh";

/**
 * Starts MediaPipe FaceMesh and drives the provided <video> element.
 * Returns latest multiFaceLandmarks and a ready flag.
 */
export type FaceResult = {
  multiFaceLandmarks: Array<Array<{ x: number; y: number; z: number }>>;
};

export default function useFaceMesh(video: HTMLVideoElement | null) {
  const [ready, setReady] = useState(false);
  const [data, setData] = useState<FaceResult | null>(null);
  const faceRef = useRef<any>(null);
  const cameraRef = useRef<any>(null);

  useEffect(() => {
    let canceled = false;

    (async () => {
      const { FaceMesh } = await import("@mediapipe/face_mesh");
      const { Camera } = await import("@mediapipe/camera_utils");

      const fm = new FaceMesh({
        locateFile: (file: string) =>
          `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/${file}`,
      });

      fm.setOptions({
        maxNumFaces: 1,
        refineLandmarks: true,
        minDetectionConfidence: 0.5,
        minTrackingConfidence: 0.5,
      });

      fm.onResults((res: Results) => {
        if (canceled) return;
        // console.log("[FaceMesh] results");
        setData({ multiFaceLandmarks: (res.multiFaceLandmarks as any) ?? [] });
      });

      faceRef.current = fm;

      if (video) {
        // MediaPipe Camera will request the stream and feed <video> frames into FaceMesh
        const cam = new Camera(video, {
          onFrame: async () => {
            await fm.send({ image: video });
          },
          width: 1280,
          height: 720,
        });
        cameraRef.current = cam;
        await cam.start();
        setReady(true);
      }
    })();

    return () => {
      canceled = true;
      try { cameraRef.current?.stop?.(); } catch {}
      try { faceRef.current?.close?.(); } catch {}
    };
  }, [video]);

  return { ready, data };
}
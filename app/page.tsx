"use client";
import dynamic from "next/dynamic";
import KioskChrome from "@/components/KioskChrome";
import CaptureButton from "@/modules/capture/CaptureButton";

const MirrorOverlay = dynamic(() => import("@/modules/mirror/MirrorOverlay"), { ssr: false });

export default function Page() {
  const quickActions = (
    <div className="grid grid-cols-1 gap-2">
      <CaptureButton />
    </div>
  );

  const statusRight = (
    <span className="rounded-lg border px-2 py-1 text-xs bg-white/70">Camera: Active</span>
  );

  return (
    <KioskChrome quickActions={quickActions} statusRight={statusRight}>
      <div className="grid grid-cols-2 gap-4 h-full">
        {/* Intro / copy */}
        <div className="rounded-2xl border p-6">
          <h1 className="font-playfair text-3xl">MadHeads Web Kiosk</h1>
          <p className="mt-2 text-sm text-brand-dark/70">
            Sprint 3 complete: photo capture with timestamped filenames.
            Face landmarks & auto placement will arrive in Sprint 4.
          </p>
        </div>

        {/* Camera card (no overlay controls) */}
        <div className="rounded-2xl border p-6 overflow-hidden">
          <h2 className="font-semibold">Camera</h2>
          <p className="text-sm opacity-70 mb-3">Live mirrored feed. Click “Capture Photo” to save.</p>

          <div className="h-[62vh] rounded-xl grid place-items-center overflow-hidden relative">
            {/* Mirror canvas; keep your normal module */}
            <MirrorOverlay width={960} height={540} />
          </div>
        </div>
      </div>
    </KioskChrome>
  );
}
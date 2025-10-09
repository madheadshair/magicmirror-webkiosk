"use client";
import { useState } from "react";
import useCapture from "./useCapture";

export default function CaptureButton() {
  const { capture } = useCapture();
  const [busy, setBusy] = useState(false);

  function timestampFilename(prefix = "madheads") {
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, "0");
    const ts = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}_${pad(
      now.getHours()
    )}-${pad(now.getMinutes())}-${pad(now.getSeconds())}`;
    return `${prefix}-${ts}.png`;
  }

  async function onClick() {
    try {
      setBusy(true);
      const filename = timestampFilename("madheads");
      capture({ filename });
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      onClick={onClick}
      disabled={busy}
      className="rounded-xl border px-3 py-2 text-sm hover:bg-brand-primary/5 disabled:opacity-50"
    >
      {busy ? "Capturing…" : "Capture Photo"}
    </button>
  );
}
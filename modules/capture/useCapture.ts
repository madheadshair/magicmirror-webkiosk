"use client";
export type CaptureOptions = { filename?: string; watermark?: string };

export default function useCapture() {
  function downloadURI(uri: string, name: string) {
    const a = document.createElement("a");
    a.href = uri; a.download = name; document.body.appendChild(a);
    a.click(); a.remove();
  }

  function capture(opts: CaptureOptions = {}) {
    const source = document.getElementById("mirror-canvas") as HTMLCanvasElement | null;
    if (!source) throw new Error("Mirror canvas not found (add id='mirror-canvas' in MirrorOverlay.tsx)");
    const overlayImg = document.getElementById("overlay-img") as HTMLImageElement | null;

    const w = source.width, h = source.height;
    const out = document.createElement("canvas"); out.width = w; out.height = h;
    const ctx = out.getContext("2d")!;
    ctx.drawImage(source, 0, 0, w, h);

    if (overlayImg && overlayImg.complete) {
      const cRect = source.getBoundingClientRect();
      const iRect = overlayImg.getBoundingClientRect();
      const sx = w / cRect.width, sy = h / cRect.height;
      const x = (iRect.left - cRect.left) * sx;
      const y = (iRect.top - cRect.top) * sy;
      const dw = iRect.width * sx, dh = iRect.height * sy;
      ctx.drawImage(overlayImg, x, y, dw, dh);
    }

    // watermark
    const watermark = opts.watermark ?? "MadHeads • Be Happy!!";
    ctx.save();
    ctx.font = Math.round(h * 0.035) + "px Montserrat, Arial, sans-serif";
    ctx.textAlign = "right"; ctx.textBaseline = "bottom";
    ctx.fillStyle = "rgba(0,0,0,0.45)"; ctx.fillText(watermark, w - 22, h - 18);
    ctx.fillStyle = "rgba(255,255,255,0.9)"; ctx.fillText(watermark, w - 20, h - 20);
    ctx.restore();

    const uri = out.toDataURL("image/png");
    const filename = opts.filename ?? ("madheads-" + new Date().toISOString().replace(/[:.]/g, "-") + ".png");
    downloadURI(uri, filename);
    return uri;
  }

  return { capture };
}
"use client";
export default function useCapture() {
  function capture({ filename = "madheads.png" } = {}) {
    const mirror = document.getElementById("mirror-canvas") as HTMLCanvasElement | null;
    if (!mirror) return;

    // clone current mirror frame
    const out = document.createElement("canvas");
    out.width = mirror.width;
    out.height = mirror.height;
    const ctx = out.getContext("2d")!;
    ctx.drawImage(mirror, 0, 0);

    // draw patch if available
    const patchState = (window as any).__mhPatch;
    if (patchState) {
      const { src, x, y, scale, rotation, baseWidth, opacity } = patchState;
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        ctx.save();
        ctx.globalAlpha = opacity ?? 1;
        ctx.translate(x, y);
        ctx.rotate(rotation);
        ctx.scale(scale, scale);
        ctx.drawImage(img, -baseWidth/2, -img.naturalHeight * (baseWidth/img.naturalWidth)/2,
          baseWidth, img.naturalHeight * (baseWidth/img.naturalWidth));
        ctx.restore();
        download(out, filename);
      };
      img.src = src;
      return;
    }

    // no patch
    download(out, filename);
  }

  function download(canvas: HTMLCanvasElement, filename: string) {
    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = filename;
    a.click();
  }

  return { capture };
}
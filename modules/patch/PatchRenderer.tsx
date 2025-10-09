"use client";
import React, { useEffect, useRef, useState } from "react";

type Transform = { x: number; y: number; scale: number; rotation: number };

export default function PatchRenderer({
  src,
  transform,
  baseWidth = 400,
  opacity = 1,
  visible = true,
  editing = false,
  onChangeTransform,
}: {
  src: string;
  transform: Transform;
  baseWidth?: number;
  opacity?: number;
  visible?: boolean;
  editing?: boolean;
  onChangeTransform?: (t: Transform) => void;
}) {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [loaded, setLoaded] = useState(false);
  const dragRef = useRef<{ ox: number; oy: number; startX: number; startY: number } | null>(null);

  useEffect(() => {
    const img = imgRef.current;
    if (!img) return;
    const onLoad = () => setLoaded(true);
    img.addEventListener("load", onLoad);
    return () => img.removeEventListener("load", onLoad);
  }, []);

  // Drag to move
  function onMouseDown(e: React.MouseEvent) {
    if (!editing || !onChangeTransform) return;
    e.preventDefault();
    dragRef.current = { ox: transform.x, oy: transform.y, startX: e.clientX, startY: e.clientY };
    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
  }
  function onMouseMove(e: MouseEvent) {
    if (!dragRef.current || !onChangeTransform) return;
    const { ox, oy, startX, startY } = dragRef.current;
    onChangeTransform({ ...transform, x: ox + (e.clientX - startX), y: oy + (e.clientY - startY) });
  }
  function onMouseUp() {
    dragRef.current = null;
    window.removeEventListener("mousemove", onMouseMove);
    window.removeEventListener("mouseup", onMouseUp);
  }

  // Wheel to scale (Shift+Wheel to rotate)
  function onWheel(e: React.WheelEvent) {
    if (!editing || !onChangeTransform) return;
    e.preventDefault();

    // When Shift is held, some browsers/devices send horizontal scrolling (deltaX)
    // instead of vertical (deltaY). Use whichever has the larger magnitude.
    if (e.shiftKey) {
      const wheel = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      const ROTATE_SENS = 0.002; // radians per wheel unit
      onChangeTransform({
        ...transform,
        rotation: transform.rotation + (-wheel) * ROTATE_SENS,
      });
      return;
    }

    // Default: scale with wheel (natural scroll up = bigger, down = smaller)
    const SCALE_SENS = 0.0015;
    const factor = 1 + (-e.deltaY) * SCALE_SENS;
    const next = Math.max(0.1, Math.min(5, transform.scale * factor));
    onChangeTransform({ ...transform, scale: next });
  }

  if (!visible || !src) return null;

  // We render with the image’s **center** anchored at (x, y)
  const style: React.CSSProperties = {
    position: "absolute",
    left: transform.x,
    top: transform.y,
    transform: `translate(-50%, -50%) rotate(${transform.rotation}rad) scale(${transform.scale})`,
    transformOrigin: "50% 50%",
    opacity,
    pointerEvents: editing ? "auto" : "none",
    cursor: editing ? "grab" : "default",
    userSelect: "none",
  };

  // Render at the artwork’s “design width”; scale() handles the rest
  const width = baseWidth;

  return (
    <img
      ref={imgRef}
      src={src}
      alt="patch"
      width={width}
      style={style}
      onMouseDown={onMouseDown}
      onWheel={onWheel}
      draggable={false}
    />
  );
}
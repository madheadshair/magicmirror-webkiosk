"use client";
import React, { useEffect, useMemo, useRef, useState } from "react";

type T = { x: number; y: number; scale: number; rotation: number };

type Props = {
  /** Patch image URL (file object URL or public URL) */
  src: string;
  /** Absolute transform in canvas pixel space (center-anchored) */
  transform: T;
  /** A “reference width” the patch was designed for (used to derive scale) */
  baseWidth?: number;
  /** Extra opacity for the image */
  opacity?: number;
  /** Should the user be able to drag/rotate/scale? */
  editing?: boolean;
  /** Show/Hide element (kept mounted) */
  visible?: boolean;
  /** Called with the *absolute* transform as the user edits */
  onChangeTransform?: (t: T) => void;
};

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

export default function PatchRenderer({
  src,
  transform,
  baseWidth = 400,
  opacity = 1,
  editing = false,
  visible = true,
  onChangeTransform,
}: Props) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const dragOrigin = useRef<{ x: number; y: number; startX: number; startY: number } | null>(null);

  // Load the image once `src` changes
  useEffect(() => {
    let alive = true;
    const i = new Image();
    i.crossOrigin = "anonymous"; // in case remote transparent pngs are used
    i.onload = () => {
      if (!alive) return;
      setImg(i);
    };
    i.src = src;
    return () => {
      alive = false;
    };
  }, [src]);

  // Local copy so we can mutate while editing and notify parent
  const [local, setLocal] = useState<T>(transform);
  useEffect(() => {
    setLocal(transform);
  }, [transform.x, transform.y, transform.scale, transform.rotation]); // only when true changes come from parent

  // Drag handlers (absolute pixel space, same as canvas)
  function onPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (!editing) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    dragOrigin.current = { x: e.clientX, y: e.clientY, startX: local.x, startY: local.y };
  }
  function onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!editing || !dragging || !dragOrigin.current) return;
    const dx = e.clientX - dragOrigin.current.x;
    const dy = e.clientY - dragOrigin.current.y;
    const nx = dragOrigin.current.startX + dx;
    const ny = dragOrigin.current.startY + dy;
    const next = { ...local, x: nx, y: ny };
    setLocal(next);
    onChangeTransform?.(next);
  }
  function onPointerUp(e: React.PointerEvent<HTMLDivElement>) {
    if (!editing) return;
    setDragging(false);
    dragOrigin.current = null;
  }

  // Wheel = scale, Shift+Wheel = rotate (both directions)
  function onWheel(e: React.WheelEvent<HTMLDivElement>) {
    if (!editing) return;

    e.preventDefault();
    // Firefox reports deltaMode steps — normalize
    const delta = e.deltaY ? e.deltaY : 0;
    if (e.shiftKey) {
      // rotate: negative = wheel up (counter-clockwise), positive = wheel down (clockwise)
      const next = { ...local, rotation: local.rotation + (delta > 0 ? 0.03 : -0.03) };
      setLocal(next);
      onChangeTransform?.(next);
    } else {
      // scale around center
      const factor = delta > 0 ? 0.96 : 1.04;
      const next = { ...local, scale: clamp(local.scale * factor, 0.1, 8) };
      setLocal(next);
      onChangeTransform?.(next);
    }
  }

  // Compute render size based on baseWidth and scale vs the actual image size
  const render = useMemo(() => {
    if (!img) return { w: 0, h: 0, k: 1 };
    const k = (local.scale * baseWidth) / img.width;
    return { w: img.width * k, h: img.height * k, k };
  }, [img, local.scale, baseWidth]);

  // Absolutely position at (0,0) inside the relative parent.
  // Then move to `local.x, local.y` with CSS transform.
  // Transform origin is explicitly the image center.
  return (
    <div
      ref={rootRef}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onWheel={onWheel}
      style={{
        position: "absolute",
        inset: 0, // same box as the canvas
        zIndex: 10, // above the camera canvas
        pointerEvents: editing ? "auto" : "none", // allow grabbing only in edit mode
        userSelect: "none",
        display: visible ? "block" : "none",
      }}
      aria-hidden={!visible}
    >
      {img && (
        <img
          ref={imgRef}
          src={src}
          draggable={false}
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            transform: `translate(${local.x}px, ${local.y}px) rotate(${local.rotation}rad) translate(-50%, -50%) scale(${render.k})`,
            transformOrigin: "center center",
            opacity,
            // helpful border while debugging editor hit area; leave commented out
            // outline: editing ? "1px dashed rgba(255,255,255,0.5)" : "none",
            cursor: editing ? (dragging ? "grabbing" : "grab") : "default",
            willChange: "transform",
          }}
          alt="patch"
        />
      )}
    </div>
  );
}
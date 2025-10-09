"use client";
import { useEffect, useRef } from 'react';

export default function OverlayManager({
  enabled,
  onToggle,
  src = '/overlays/hair-unit.png'
}: {
  enabled: boolean;
  onToggle: () => void;
  src?: string;
}) {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = imgRef.current;
    const wrap = wrapRef.current;
    if (!enabled || !el || !wrap) return;

    let dragging = false;
    let startX = 0, startY = 0;

    function onDown(e: MouseEvent | TouchEvent) {
      const target = imgRef.current;
      if (!target) return;
      dragging = true;
      const p = 'touches' in e ? e.touches[0] : (e as MouseEvent);
      startX = p.clientX; startY = p.clientY;
      e.preventDefault();
    }

    function onMove(e: MouseEvent | TouchEvent) {
      if (!dragging) return;
      const target = imgRef.current;
      if (!target) return;
      const p = 'touches' in e ? e.touches[0] : (e as MouseEvent);
      const dx = p.clientX - startX;
      const dy = p.clientY - startY;
      target.style.transform = `translate(${dx}px, ${dy}px)`;
    }

    function onUp() {
      if (!dragging) return;
      const target = imgRef.current;
      const w = wrapRef.current;
      if (!target || !w) return;
      const wrapRect = w.getBoundingClientRect();
      const rect = target.getBoundingClientRect();
      const left = rect.left - wrapRect.left;
      const top = rect.top - wrapRect.top;
      target.style.left = left + 'px';
      target.style.top = top + 'px';
      target.style.transform = 'translate(0,0)';
      dragging = false;
    }

    function onWheel(e: WheelEvent) {
      const target = imgRef.current;
      if (!target) return;
      const delta = -Math.sign(e.deltaY) * (e.metaKey || e.ctrlKey ? 4 : 12);
      const w = Math.max(24, target.clientWidth + delta);
      const h = (target.naturalHeight / target.naturalWidth) * w;
      target.style.width = w + 'px';
      target.style.height = h + 'px';
    }

    el.addEventListener('mousedown', onDown);
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    el.addEventListener('touchstart', onDown, { passive: false });
    window.addEventListener('touchmove', onMove, { passive: false });
    window.addEventListener('touchend', onUp);
    wrap.addEventListener('wheel', onWheel, { passive: false });

    return () => {
      el.removeEventListener('mousedown', onDown);
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      el.removeEventListener('touchstart', onDown);
      window.removeEventListener('touchmove', onMove);
      window.removeEventListener('touchend', onUp);
      wrap.removeEventListener('wheel', onWheel);
    };
  }, [enabled, src]);

  return (
    <div className="w-full h-full absolute inset-0 pointer-events-none" ref={wrapRef}>
      {enabled && (
        <img
          id="overlay-img"
          ref={imgRef}
          src={src}
          alt="overlay"
          draggable={false}
          className="absolute left-1/2 top-1/3 -translate-x-1/2 -translate-y-1/2 pointer-events-auto select-none"
          style={{ width: 220, height: 'auto' }}
          onClick={onToggle}
        />
      )}
    </div>
  );
}
"use client";
import KioskChrome from '@/components/KioskChrome'
import { useEffect, useState } from 'react'

export default function Page() {
  const [isFs, setIsFs] = useState(false)
  useEffect(() => {
    function onChange() {
      setIsFs(Boolean(document.fullscreenElement))
    }
    document.addEventListener('fullscreenchange', onChange)
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [])

  const enterFs = async () => {
    await document.documentElement.requestFullscreen().catch(() => {})
  }

  return (
    <KioskChrome>
      <div className="h-full w-full grid grid-cols-2 gap-4">
        <div className="rounded-2xl border p-6 flex flex-col justify-between">
          <div>
            <h1 className="font-playfair text-3xl">MadHeads Web Kiosk</h1>
            <p className="mt-2 text-sm text-brand-dark/70">A clean, fullscreen-ready shell. Camera overlay & other modules land in Sprint 2.</p>
          </div>
          <div className="text-xs opacity-70">
            <div>Fullscreen: {isFs ? 'Enabled' : 'Disabled'}</div>
            <button onClick={enterFs} className="mt-2 rounded-xl border px-3 py-2 text-sm hover:bg-brand-primary/5">Enter Fullscreen</button>
          </div>
        </div>
        <div className="rounded-2xl border p-6">
          <h2 className="font-semibold">Camera Overlay (Placeholder)</h2>
          <p className="text-sm opacity-70 mb-3">We will bring the Magic Mirror overlay here in Sprint 2.</p>
          <div className="h-[62vh] rounded-xl border-dashed border-2 grid place-items-center">
            <span className="text-xs opacity-60">Reserved Area • 1080p friendly</span>
          </div>
        </div>
      </div>
    </KioskChrome>
  )
}

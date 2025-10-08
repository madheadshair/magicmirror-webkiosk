"use client";
import KioskChrome from '@/components/KioskChrome'
import { useEffect, useState } from 'react'
import dynamic from 'next/dynamic'

const MirrorOverlay = dynamic(() => import('@/modules/mirror/MirrorOverlay'), { ssr: false });

export default function Page() {
  const [isFs, setIsFs] = useState(false)
  const [mirrorOn, setMirrorOn] = useState(true)

  useEffect(() => {
    function onChange() { setIsFs(Boolean(document.fullscreenElement)) }
    document.addEventListener('fullscreenchange', onChange)
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [])

  const enterFs = async () => { await document.documentElement.requestFullscreen().catch(() => {}) }

  return (
    <KioskChrome>
      <div className="h-full w-full grid grid-cols-2 gap-4">
        <div className="rounded-2xl border p-6 flex flex-col justify-between">
          <div>
            <h1 className="font-playfair text-3xl">MadHeads Web Kiosk</h1>
            <p className="mt-2 text-sm text-brand-dark/70">
              Sprint 2: Camera overlay integrated. Toggle below to enable/disable.
            </p>
          </div>
          <div className="text-xs opacity-70 space-y-2">
            <div>Fullscreen: {isFs ? 'Enabled' : 'Disabled'}</div>
            <button onClick={enterFs} className="rounded-xl border px-3 py-2 text-sm hover:bg-brand-primary/5">
              Enter Fullscreen
            </button>
            <div className="pt-2">
              <span className="mr-2">Mirror:</span>
              <button
                onClick={() => setMirrorOn(v => !v)}
                className="rounded-xl border px-3 py-2 text-sm hover:bg-brand-primary/5"
              >
                {mirrorOn ? 'Turn OFF' : 'Turn ON'}
              </button>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border p-6 overflow-hidden">
          <h2 className="font-semibold">Camera Overlay</h2>
          <p className="text-sm opacity-70 mb-3">
            Live camera feed with mirrored canvas and a simple overlay frame.
          </p>
          <div className="h-[62vh] rounded-xl grid place-items-center overflow-hidden">
            {mirrorOn ? <MirrorOverlay width={960} height={540} /> : <span className="text-xs opacity-60">Mirror is OFF</span>}
          </div>
        </div>
      </div>
    </KioskChrome>
  )
}

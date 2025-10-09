# MadHeads Web Kiosk

A fullscreen, brand-styled web kiosk built for **MadHeads** retail and in-store experiences.  
This project serves as the parent shell for all MadHeads modules — including Camera Overlay (Magic Mirror), Product Display, Loyalty Dashboard, and Lead Management.

---

## 🚀 Sprint 1 — Deliverables
- ✅ Next.js 14 + Tailwind base setup  
- ✅ Fullscreen Kiosk shell with left navigation, top bar, and footer  
- ✅ Brand colors & “Be Happy!!” tagline integrated  
- ✅ Camera Overlay placeholder section (for Magic Mirror integration in Sprint 2)  
- ✅ Clean `.gitignore` and deployment-ready structure  

---

## 🧱 Tech Stack
- **Framework:** Next.js 14  
- **UI Layer:** React 18 + Tailwind CSS  
- **Language:** TypeScript  
- **Deployment:** Vercel  

---

## 🧩 Local Setup
```bash
git clone https://github.com/madheadshair/magicmirror-webkiosk.git
cd magicmirror-webkiosk
npm install
npm run dev

# Sprint 2 Additions (Camera Overlay)

## Files
- modules/mirror/MirrorOverlay.tsx
- modules/mirror/hooks/useCameraFeed.ts
- app/page.tsx (REPLACE your existing file with app.page.sprint2.tsx content)

## Steps
1. Copy the entire `modules/` folder into your repo root: `madheads-web-kiosk/`.
2. Open `app/page.tsx` and replace its content with the `app.page.sprint2.tsx` provided in this zip.
3. Run locally:
   ```bash
   npm run dev
   ```
   Approve the camera permission prompt.

## Notes
- The camera is mirrored horizontally to behave like a mirror.
- A frame and crosshair overlay is drawn on a canvas above the video.
- Use the Mirror ON/OFF button in the left card to toggle the feed.

Sprint 3 Enhanced Starter
Includes:
- Quick Actions integrated into KioskChrome
- Toast feedback component
- OverlayManager accepts external control (Show/Hide)

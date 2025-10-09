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

/**
 * Loads `/logo.jpeg` (blue graph monogram on white) and extracts the vector-like
 * mark onto a transparent background tinted in Signal Orange (#f97316),
 * without altering the original file on disk.
 */

let cachedCanvas: HTMLCanvasElement | null = null;
let cachedDataUrl: string | null = null;
let pending: Promise<{ canvas: HTMLCanvasElement | null; dataUrl: string }> | null = null;

export function loadOrangeLogo(): Promise<{ canvas: HTMLCanvasElement | null; dataUrl: string }> {
  const src = `${import.meta.env.BASE_URL}logo.jpeg`;
  if (cachedDataUrl) return Promise.resolve({ canvas: cachedCanvas, dataUrl: cachedDataUrl });
  if (pending) return pending;

  pending = new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const size = 192;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve({ canvas: null, dataUrl: src });
          return;
        }
        ctx.drawImage(img, 0, 0, size, size);
        const imageData = ctx.getImageData(0, 0, size, size);
        const d = imageData.data;
        for (let i = 0; i < d.length; i += 4) {
          // Original mark is royal blue (R≈0, B≈255) on white (R≈255, B≈255).
          const r = d[i];
          const t = Math.max(0, Math.min(1, (240 - r) / 215));
          d[i] = 249; // #f97316
          d[i + 1] = 115;
          d[i + 2] = 22;
          d[i + 3] = Math.round(t * 255);
        }
        ctx.putImageData(imageData, 0, 0);
        cachedCanvas = canvas;
        cachedDataUrl = canvas.toDataURL('image/png');
        resolve({ canvas, dataUrl: cachedDataUrl });
      } catch {
        resolve({ canvas: null, dataUrl: src });
      }
    };
    img.onerror = () => resolve({ canvas: null, dataUrl: src });
    img.src = src;
  });

  return pending;
}

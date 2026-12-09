/**
 * Loads `/logo.jpeg` (blue graph monogram on white) once and extracts the vector-like
 * mark onto a transparent background tinted in any target RGB accent color,
 * without altering the original file on disk.
 */

const cache = new Map<string, { canvas: HTMLCanvasElement | null; dataUrl: string }>();
let sourceImagePromise: Promise<HTMLImageElement | null> | null = null;

function loadSourceImage(): Promise<HTMLImageElement | null> {
  if (sourceImagePromise) return sourceImagePromise;
  const src = `${import.meta.env.BASE_URL}logo.jpeg`;
  sourceImagePromise = new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
  return sourceImagePromise;
}

export async function loadTintedLogo(
  rgb: readonly [number, number, number] = [249, 115, 22],
): Promise<{ canvas: HTMLCanvasElement | null; dataUrl: string }> {
  const key = rgb.join(',');
  const hit = cache.get(key);
  if (hit) return hit;

  const src = `${import.meta.env.BASE_URL}logo.jpeg`;
  const img = await loadSourceImage();
  if (!img) return { canvas: null, dataUrl: src };

  try {
    const size = 192;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return { canvas: null, dataUrl: src };

    ctx.drawImage(img, 0, 0, size, size);
    const imageData = ctx.getImageData(0, 0, size, size);
    const d = imageData.data;
    const [tr, tg, tb] = rgb;
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i];
      const t = Math.max(0, Math.min(1, (240 - r) / 215));
      d[i] = tr;
      d[i + 1] = tg;
      d[i + 2] = tb;
      d[i + 3] = Math.round(t * 255);
    }
    ctx.putImageData(imageData, 0, 0);
    const result = { canvas, dataUrl: canvas.toDataURL('image/png') };
    cache.set(key, result);
    return result;
  } catch {
    return { canvas: null, dataUrl: src };
  }
}

export const loadOrangeLogo = () => loadTintedLogo([249, 115, 22]);

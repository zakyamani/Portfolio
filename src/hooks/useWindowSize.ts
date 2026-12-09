import { useEffect, useState } from 'react';

export interface WindowSize {
  width: number;
  height: number;
}

const read = (): WindowSize => ({
  width: typeof window === 'undefined' ? 1280 : window.innerWidth,
  height: typeof window === 'undefined' ? 800 : window.innerHeight,
});

/** Tracks the viewport size so the HTML5 canvas always fills the screen (incl. mobile rotation). */
export function useWindowSize(): WindowSize {
  const [size, setSize] = useState<WindowSize>(read);

  useEffect(() => {
    let frame = 0;
    const onResize = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => setSize(read()));
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    window.visualViewport?.addEventListener('resize', onResize);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
      window.visualViewport?.removeEventListener('resize', onResize);
    };
  }, []);

  return size;
}

/** Breakpoint helper aligned with Tailwind's `md` (768px). */
export const isMobileWidth = (width: number) => width < 768;

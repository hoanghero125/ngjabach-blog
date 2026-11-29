import { useEffect } from 'react';

// The page frame: two gilded strips down the sides of the page on wide screens, like the gold
// border of a Library of Ruina page, and a small gold ripple where the reader clicks.
// Both are decoration only: no pointer events, hidden from screen readers, off in print. For anyone
// who prefers reduced motion (an OS setting; Windows "animation effects" off counts) the ripple does
// not grow, it only fades. Colours: --strip-* in globals.css.

const TILE = 236; // one ornament per tile; the tile repeats down the strip

function StripSvg({ id }: { id: string }) {
  return (
    <svg width="34" height="100%" xmlns="http://www.w3.org/2000/svg">
      <defs>
        {/* In tile units, so zero-width strokes (the spine) are painted too. */}
        <linearGradient id={`${id}-g`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2={TILE}>
          <stop offset="0" style={{ stopColor: 'var(--strip-1)' }} />
          <stop offset="0.5" style={{ stopColor: 'var(--strip-2)' }} />
          <stop offset="1" style={{ stopColor: 'var(--strip-1)' }} />
        </linearGradient>
        <pattern id={`${id}-p`} width="34" height={TILE} patternUnits="userSpaceOnUse">
          <g fill="none" stroke={`url(#${id}-g)`}>
            {/* outer rails */}
            <path d={`M3 0V${TILE}M31 0V${TILE}`} strokeWidth="1" />
            {/* inner fine rails, opened around the ornament */}
            <path d={`M7 0V96M7 140V${TILE}M27 0V96M27 140V${TILE}`} strokeWidth="0.5" />
            {/* the spine */}
            <path d={`M17 0V86M17 150V${TILE}`} strokeWidth="0.6" />
            {/* a double diamond with stepped brackets, art deco */}
            <path d="M17 86L27 118L17 150L7 118Z" strokeWidth="1" />
            <path d="M17 98L22.5 118L17 138L11.5 118Z" strokeWidth="0.7" />
            <path d="M7 96H11V100M27 96H23V100M7 140H11V136M27 140H23V136" strokeWidth="0.6" />
          </g>
          <path d="M17 112L19 118L17 124L15 118Z" fill={`url(#${id}-g)`} />
          <circle cx="17" cy="0" r="1.6" fill={`url(#${id}-g)`} />
          <circle cx="17" cy={TILE} r="1.6" fill={`url(#${id}-g)`} />
        </pattern>
      </defs>
      <rect width="34" height="100%" fill={`url(#${id}-p)`} />
    </svg>
  );
}

export function GoldStrips() {
  return (
    <div aria-hidden="true" className="gold-frame">
      <div className="gold-strip gold-strip-left">
        <StripSvg id="strip-l" />
      </div>
      <div className="gold-strip gold-strip-right">
        <StripSvg id="strip-r" />
      </div>
    </div>
  );
}

/** A gold ripple at the click point (mouse and pen; touch has its own feedback). */
export function ClickRipple() {
  useEffect(() => {
    const onDown = (e: PointerEvent) => {
      if (e.pointerType === 'touch' || e.button !== 0) return;
      const dot = document.createElement('span');
      dot.className = 'click-ripple';
      dot.setAttribute('aria-hidden', 'true');
      dot.style.left = `${e.clientX}px`;
      dot.style.top = `${e.clientY}px`;
      document.body.appendChild(dot);
      const done = () => dot.remove();
      dot.addEventListener('animationend', done, { once: true });
      window.setTimeout(done, 800);
    };
    document.addEventListener('pointerdown', onDown, { passive: true });
    return () => document.removeEventListener('pointerdown', onDown);
  }, []);
  return null;
}

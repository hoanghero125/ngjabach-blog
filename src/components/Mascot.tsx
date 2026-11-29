// Roland, the site's mascot: a sticker cut from the chibi Roland image Bach chose
// (public/img/roland/, made by scripts/make-mascot.py; see docs/development/2026-11-29_cv-upgrade.md).

export default function Mascot({ size = 56, className = '', alt = '' }: { size?: number; className?: string; alt?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/img/roland/roland-256.png"
      srcSet="/img/roland/roland-128.png 128w, /img/roland/roland-256.png 256w, /img/roland/roland-512.png 512w"
      sizes={`${size}px`}
      width={size}
      height={size}
      alt={alt}
      aria-hidden={alt ? undefined : true}
      draggable={false}
      className={`mascot select-none ${className}`}
    />
  );
}

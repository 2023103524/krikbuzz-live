export function KrikbuzzLogo({ className = 'h-7 w-auto', variant = 'transparent' }) {
  const src =
    variant === 'green'
      ? '/images/logo-green.png'
      : variant === 'white'
      ? '/images/logo-white.png'
      : '/krikbuzz-logo.png';

  return (
    <img
      src={src}
      alt="Krikbuzz Live"
      className={`${className} object-contain shrink-0`}
    />
  );
}

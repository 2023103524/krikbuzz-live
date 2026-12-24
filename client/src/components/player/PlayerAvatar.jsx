import { useEffect, useState } from 'react';

const SIZE_CLASSES = {
  sm: 'h-7 w-7 text-[10px]',
  md: 'h-10 w-10 text-xs',
  lg: 'h-16 w-16 text-lg',
};

function getInitials(name = '') {
  return String(name)
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');
}

export function PlayerAvatar({
  name = '',
  avatarUrl = '',
  size = 'md',
  fallbackClass = 'bg-gradient-to-br from-[#009270] to-slate-800 text-white',
  className = '',
}) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [avatarUrl, name]);

  const sizeClass = SIZE_CLASSES[size] || SIZE_CLASSES.md;

  if (avatarUrl && !imgFailed) {
    return (
      <img
        src={avatarUrl}
        alt={name}
        loading="lazy"
        onError={() => setImgFailed(true)}
        className={`${sizeClass} rounded-full object-cover object-top border border-gray-200 bg-gray-100 shrink-0 ${className}`}
      />
    );
  }

  return (
    <span
      aria-label={name}
      className={`${sizeClass} inline-flex items-center justify-center rounded-full font-black shrink-0 ${fallbackClass} ${className}`}
    >
      {getInitials(name)}
    </span>
  );
}

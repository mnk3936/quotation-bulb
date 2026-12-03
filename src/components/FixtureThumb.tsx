import React from 'react';
import { ImagePlus } from 'lucide-react';
import type { FixtureCategory } from '../types/studio';

interface FixtureThumbProps {
  imageDataUrl?: string;
  name: string;
  category: FixtureCategory;
  sizeClass?: string;
  roundedClass?: string;
  tone?: 'theme' | 'paper';
  onUploadClick?: () => void;
  uploadLabel?: string;
}

function CategoryLineArt({
  category,
  tone = 'theme',
}: {
  category: FixtureCategory;
  tone?: 'theme' | 'paper';
}) {
  const stroke = tone === 'paper' ? '#0057ff' : 'var(--accent-ink, #6ba1ff)';
  const softFill = tone === 'paper' ? '#e8eef9' : 'var(--bg-hover)';
  const accent = tone === 'paper' ? '#384364' : 'var(--text-secondary)';

  switch (category) {
    case 'Chandelier':
      return (
        <svg viewBox="0 0 80 80" className="w-10 h-10" fill="none" aria-hidden="true">
          <path d="M40 8V22" stroke={accent} strokeWidth="1.8" strokeLinecap="round" />
          <path d="M16 42C16 28 27 22 40 22C53 22 64 28 64 42" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" />
          <ellipse cx="40" cy="44" rx="24" ry="8" stroke={accent} strokeWidth="1.6" />
          <circle cx="22" cy="48" r="4" fill={softFill} stroke={stroke} strokeWidth="1.5" />
          <circle cx="40" cy="52" r="4.5" fill={softFill} stroke={stroke} strokeWidth="1.5" />
          <circle cx="58" cy="48" r="4" fill={softFill} stroke={stroke} strokeWidth="1.5" />
        </svg>
      );
    case 'Wall Sconce':
      return (
        <svg viewBox="0 0 80 80" className="w-10 h-10" fill="none" aria-hidden="true">
          <path d="M24 18V62" stroke={accent} strokeWidth="2" strokeLinecap="round" />
          <path d="M24 38H38" stroke={accent} strokeWidth="1.8" strokeLinecap="round" />
          <path d="M36 50C36 33 44 22 54 22C62 22 64 34 64 50H36Z" fill={softFill} stroke={stroke} strokeWidth="1.7" />
        </svg>
      );
    case 'Track & Spot':
      return (
        <svg viewBox="0 0 80 80" className="w-10 h-10" fill="none" aria-hidden="true">
          <path d="M12 20H68" stroke={accent} strokeWidth="2.2" strokeLinecap="round" />
          <path d="M28 20V28" stroke={accent} strokeWidth="1.8" />
          <rect x="20" y="28" width="16" height="22" rx="8" transform="rotate(-14 28 39)" fill={softFill} stroke={stroke} strokeWidth="1.7" />
          <path d="M52 20V28" stroke={accent} strokeWidth="1.8" />
          <rect x="44" y="28" width="16" height="22" rx="8" transform="rotate(14 52 39)" fill={softFill} stroke={stroke} strokeWidth="1.7" />
        </svg>
      );
    case 'Floor & Table':
      return (
        <svg viewBox="0 0 80 80" className="w-10 h-10" fill="none" aria-hidden="true">
          <path d="M22 36C22 22 30 16 40 16C50 16 58 22 58 36H22Z" fill={softFill} stroke={stroke} strokeWidth="1.7" />
          <path d="M40 36V62" stroke={accent} strokeWidth="1.8" strokeLinecap="round" />
          <path d="M28 62C28 58 33 56 40 56C47 56 52 58 52 62H28Z" fill={softFill} stroke={accent} strokeWidth="1.7" />
        </svg>
      );
    case 'Architectural':
      return (
        <svg viewBox="0 0 80 80" className="w-10 h-10" fill="none" aria-hidden="true">
          <path d="M16 46C16 28 27 18 40 18C53 18 64 28 64 46" stroke={accent} strokeWidth="1.8" strokeLinecap="round" />
          <path d="M23 46C23 32 30 24 40 24C50 24 57 32 57 46" stroke={stroke} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M14 54H66" stroke={accent} strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'Pendant':
    default:
      return (
        <svg viewBox="0 0 80 80" className="w-10 h-10" fill="none" aria-hidden="true">
          <path d="M40 10V26" stroke={accent} strokeWidth="1.8" strokeLinecap="round" />
          <path d="M18 48C18 32 28 24 40 24C52 24 62 32 62 48H18Z" fill={softFill} stroke={stroke} strokeWidth="1.7" />
          <path d="M32 48C32 52.5 35.5 56 40 56C44.5 56 48 52.5 48 48" stroke={accent} strokeWidth="1.6" />
        </svg>
      );
  }
}

export const FixtureThumb: React.FC<FixtureThumbProps> = ({
  imageDataUrl,
  name,
  category,
  sizeClass = 'w-20 h-20',
  roundedClass = 'rounded-xl',
  tone = 'theme',
  onUploadClick,
  uploadLabel = 'Upload',
}) => {
  const [imgFailed, setImgFailed] = React.useState(false);

  React.useEffect(() => {
    setImgFailed(false);
  }, [imageDataUrl]);

  const showImage = Boolean(imageDataUrl && !imgFailed);
  const surfaceClass =
    tone === 'paper'
      ? 'bg-[#f2f5fb] border-[#0b1026]/12'
      : 'bg-raised border-hairline';

  return (
    <div
      className={`relative overflow-hidden border flex items-center justify-center shrink-0 group ${surfaceClass} ${sizeClass} ${roundedClass}`}
    >
      {showImage ? (
        <img
          src={imageDataUrl}
          alt={name}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <div className="flex flex-col items-center justify-center text-center p-2">
          <CategoryLineArt category={category} tone={tone} />
        </div>
      )}

      {onUploadClick && (
        <button
          type="button"
          onClick={onUploadClick}
          title={showImage ? 'Replace product image' : 'Upload product image'}
          className={`absolute inset-0 flex flex-col items-center justify-center gap-1 transition-opacity duration-150 ${
            showImage
              ? 'bg-[var(--thumb-scrim)] text-white opacity-0 group-hover:opacity-100 focus-visible:opacity-100'
              : 'bg-transparent hover:bg-[var(--thumb-scrim)] text-muted hover:text-white'
          }`}
        >
          <ImagePlus className="w-4 h-4" strokeWidth={1.5} />
          <span className="text-xs font-medium leading-none">{uploadLabel}</span>
        </button>
      )}
    </div>
  );
};

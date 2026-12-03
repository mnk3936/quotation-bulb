import React from 'react';

interface GeminiLogoProps {
  className?: string;
}

/** Four-point curved Gemini star mark. */
export const GeminiLogo: React.FC<GeminiLogoProps> = ({
  className = 'w-4 h-4',
}) => (
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
    className={className}
  >
    <path d="M12 2C12.35 7.2 16.8 11.65 22 12C16.8 12.35 12.35 16.8 12 22C11.65 16.8 7.2 12.35 2 12C7.2 11.65 11.65 7.2 12 2Z" />
  </svg>
);
